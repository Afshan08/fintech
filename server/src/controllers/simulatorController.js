import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";
import { Transaction } from "../models/Transaction.js";
import { evaluateFraudRules, handleFraudAlertsAndCases } from "../services/fraudEngine.js";
import { logAuditEvent } from "../services/auditService.js";
import { broadcastThreatEvent } from "../services/threatStream.js";

const SCENARIOS = {
  structuring: {
    summary:
      "Executed 4 rapid-fire structuring transfers under single-tx limits to test velocity detection.",
    buildSteps: (participants) => [
      { from: participants[0], to: participants[1], amount: 2400, reference: "SIM: Split wire #1" },
      { from: participants[0], to: participants[1], amount: 2800, reference: "SIM: Split wire #2" },
      { from: participants[0], to: participants[1], amount: 2600, reference: "SIM: Split wire #3" },
      { from: participants[0], to: participants[1], amount: 2900, reference: "SIM: Split wire #4" },
    ],
  },
  high_value_drain: {
    summary:
      "Executed a high-value $18,500 outbound account-drain transfer to trigger critical threshold protection.",
    buildSteps: (participants) => [
      {
        from: participants[0],
        to: participants[participants.length - 1],
        amount: 18500,
        reference: "SIM: Urgent offshore liquidation",
      },
    ],
  },
  mule_ring: {
    summary:
      "Executed a 4-hop circular mule-ring transfer chain across multiple customer wallets.",
    buildSteps: (participants) => {
      const p0 = participants[0];
      const p1 = participants[1];
      const p2 = participants[2 % participants.length];
      const p3 = participants[3 % participants.length];
      return [
        { from: p0, to: p1, amount: 6200, reference: "SIM: Mule hop 1/4" },
        { from: p1, to: p2, amount: 5900, reference: "SIM: Mule hop 2/4" },
        { from: p2, to: p3, amount: 5800, reference: "SIM: Mule hop 3/4" },
        { from: p3, to: p0, amount: 5700, reference: "SIM: Mule hop 4/4" },
      ];
    },
  },
};

export const runSimulation = async (req, res, next) => {
  try {
    const { scenario } = req.body;
    const config = SCENARIOS[scenario];

    if (!config) {
      return res.status(400).json({
        message: "Invalid scenario. Must be 'structuring', 'high_value_drain', or 'mule_ring'.",
      });
    }

    // Gather active customer wallets (prefer unfrozen, fallback to any customer wallets)
    const customers = await User.find({ role: "customer", status: "active" })
      .select("fullName email")
      .sort({ createdAt: 1 });

    const wallets = await Wallet.find({
      userId: { $in: customers.map((c) => c._id) },
    });

    const participants = customers
      .map((user) => ({
        user,
        wallet: wallets.find((w) => w.userId.toString() === user._id.toString()),
      }))
      .filter((p) => p.wallet);

    if (participants.length < 2) {
      return res.status(400).json({
        message: "At least 2 active customer wallets are required to run a simulation",
      });
    }

    const steps = config.buildSteps(participants);

    // Ensure every sender wallet has sufficient simulated funds and is unfrozen for the run
    const requiredByWallet = new Map();
    for (const step of steps) {
      const key = step.from.wallet._id.toString();
      requiredByWallet.set(key, (requiredByWallet.get(key) || 0) + step.amount);
    }

    for (const [walletId, needed] of requiredByWallet.entries()) {
      const w = await Wallet.findById(walletId);
      if (w) {
        const updates = {};
        if (w.balance < needed) {
          updates.$inc = { balance: needed - w.balance + 1000 };
        }
        if (w.isFrozen) {
          updates.$set = { isFrozen: false };
        }
        if (Object.keys(updates).length > 0) {
          await Wallet.findByIdAndUpdate(walletId, updates);
        }
      }
    }

    let transactionsCreated = 0;
    let alertsTriggered = 0;
    let casesOpened = 0;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const senderWalletId = step.from.wallet._id;
      const receiverWalletId = step.to.wallet._id;

      // Atomic debit from sender wallet
      await Wallet.findOneAndUpdate(
        { _id: senderWalletId, balance: { $gte: step.amount } },
        { $inc: { balance: -step.amount } }
      );

      const flags = await evaluateFraudRules({
        senderUserId: step.from.user._id,
        amount: step.amount,
      });

      const isFlagged = flags.length > 0;
      const status = isFlagged ? "flagged" : "completed";

      if (!isFlagged) {
        await Wallet.findByIdAndUpdate(receiverWalletId, {
          $inc: { balance: step.amount },
        });
      }

      const tx = await Transaction.create({
        senderWalletId,
        receiverWalletId,
        senderUserId: step.from.user._id,
        receiverUserId: step.to.user._id,
        amount: step.amount,
        type: "transfer",
        status,
        reference: step.reference,
      });

      transactionsCreated += 1;

      let openedCase = null;
      if (isFlagged) {
        openedCase = await handleFraudAlertsAndCases({
          transaction: tx,
          flags,
        });
        alertsTriggered += flags.length;
        if (openedCase) casesOpened += 1;
      }

      broadcastThreatEvent("simulator_step", {
        scenario,
        step: i + 1,
        totalSteps: steps.length,
        transactionId: tx._id,
        amount: step.amount,
        status,
        senderEmail: step.from.user.email,
        receiverEmail: step.to.user.email,
        flags: flags.map((f) => f.rule),
        caseNumber: openedCase?.caseNumber || null,
      });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "SIMULATOR_RUN",
      targetEntity: "Simulator",
      targetId: scenario,
      metadata: {
        scenario,
        transactionsCreated,
        alertsTriggered,
        casesOpened,
      },
    });

    res.status(201).json({
      scenario,
      summary: config.summary,
      transactionsCreated,
      alertsTriggered,
      casesOpened,
    });
  } catch (error) {
    next(error);
  }
};
