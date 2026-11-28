import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";
import { Transaction } from "../models/Transaction.js";
import { Alert } from "../models/Alert.js";
import { InvestigationCase } from "../models/InvestigationCase.js";
import { FraudRule } from "../models/FraudRule.js";
import { EscalationRequest } from "../models/EscalationRequest.js";
import { evaluateFraudRules, handleFraudAlertsAndCases } from "../services/fraudEngine.js";
import { logAuditEvent } from "../services/auditService.js";
import { broadcastThreatEvent } from "../services/threatStream.js";

// ─── Helpers ────────────────────────────────────────────────────────────────

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Ensure a sim wallet has at least `minBalance` and is not frozen. */
async function ensureFunds(walletId, minBalance) {
  const w = await Wallet.findById(walletId);
  if (!w) return;
  const updates = {};
  if (w.balance < minBalance) updates.$set = { balance: minBalance + 5000 };
  if (w.isFrozen) updates.$set = { ...updates.$set, isFrozen: false };
  if (w.cardFrozen) updates.$set = { ...updates.$set, cardFrozen: false };
  if (Object.keys(updates).length) await Wallet.findByIdAndUpdate(walletId, updates);
}

/**
 * Execute one sim step: debit sender, evaluate fraud engine, conditionally credit receiver,
 * record transaction, and trigger auto-defense. Returns enriched step result.
 */
async function executeStep({ scenario, stepIndex, totalSteps, from, to, amount, reference, label, isLegit }) {
  await ensureFunds(from.wallet._id, amount + 1000);

  // Debit sender
  await Wallet.findOneAndUpdate(
    { _id: from.wallet._id, balance: { $gte: amount } },
    { $inc: { balance: -amount } }
  );

  const flags = await evaluateFraudRules({ senderUserId: from.user._id, amount });
  const isFlagged = flags.length > 0;
  const status = isFlagged ? "flagged" : "completed";

  // Credit receiver only if clean
  if (!isFlagged) {
    await Wallet.findByIdAndUpdate(to.wallet._id, { $inc: { balance: amount } });
  }

  const tx = await Transaction.create({
    senderWalletId: from.wallet._id,
    receiverWalletId: to.wallet._id,
    senderUserId: from.user._id,
    receiverUserId: to.user._id,
    amount,
    type: "transfer",
    status,
    reference,
  });

  let openedCase = null;
  let defenseActions = [];

  if (isFlagged) {
    openedCase = await handleFraudAlertsAndCases({ transaction: tx, flags });

    // ── AUTO-DEFENSE: respond proportionally to threat severity ──
    const hasCritical = flags.some((f) => f.severity === "critical");
    const hasHigh = flags.some((f) => f.severity === "high");

    if (hasCritical) {
      // 1. Freeze the sender wallet immediately
      await Wallet.findOneAndUpdate({ userId: from.user._id }, { $set: { isFrozen: true } });
      defenseActions.push("WALLET_FROZEN");

      // 2. Auto-escalate to admin
      if (openedCase) {
        const existing = await EscalationRequest.findOne({ caseId: openedCase._id });
        if (!existing) {
          const escNum = `ESC-${Date.now().toString().slice(-6)}`;
          await EscalationRequest.create({
            requestNumber: escNum,
            caseId: openedCase._id,
            transactionId: tx._id,
            targetUserId: from.user._id,
            requestedBy: from.user._id,
            recommendedAction: "freeze_and_refund",
            reason: `[AUTO-DEFENSE] Critical rule triggered: ${flags.map((f) => f.rule).join(", ")}. Wallet frozen and escalated automatically.`,
            status: "pending",
          });
          defenseActions.push("AUTO_ESCALATED");
        }
      }
    } else if (hasHigh) {
      // 3. Freeze virtual card only (softer response for high-severity)
      await Wallet.findOneAndUpdate({ userId: from.user._id }, { $set: { cardFrozen: true } });
      defenseActions.push("CARD_FROZEN");
    }

    // 4. For velocity attacks: enforce a temporary daily limit reduction
    const isVelocityFlag = flags.some((f) => f.rule === "RAPID_VELOCITY");
    if (isVelocityFlag) {
      await Wallet.findOneAndUpdate({ userId: from.user._id }, { $set: { dailyLimit: 500 } });
      defenseActions.push("DAILY_LIMIT_REDUCED_TO_$500");
    }

    await logAuditEvent({
      actorId: from.user._id,
      actorRole: "customer",
      action: "AUTO_DEFENSE_TRIGGERED",
      targetEntity: "Transaction",
      targetId: tx._id.toString(),
      metadata: { defenseActions, flags: flags.map((f) => f.rule), scenario },
    });
  }

  broadcastThreatEvent("simulator_step", {
    scenario,
    step: stepIndex + 1,
    totalSteps,
    label,
    isLegit,
    transactionId: tx._id,
    amount,
    status,
    senderEmail: from.user.email,
    receiverEmail: to.user.email,
    flags: flags.map((f) => f.rule),
    defenseActions,
    caseNumber: openedCase?.caseNumber || null,
  });

  return { tx, flags, isFlagged, openedCase, defenseActions };
}

// ─── Scenario Definitions ───────────────────────────────────────────────────

/**
 * STRUCTURING / SMURFING — 20 transactions.
 * Mix of 12 legit small transfers and 8 rapid sub-threshold transfers that
 * collectively trigger the RAPID_VELOCITY rule.
 */
function buildStructuringSteps(participants) {
  const steps = [];

  // 12 legit transfers across random pairs
  for (let i = 0; i < 12; i++) {
    const from = pick(participants);
    const to = pick(participants.filter((p) => p.user._id.toString() !== from.user._id.toString()));
    if (!to) continue;
    steps.push({
      from, to,
      amount: randInt(100, 1200),
      reference: pick(["Dinner split", "Rent share", "Subscription", "Repayment", "Gift"]),
      label: "LEGIT",
      isLegit: true,
    });
  }

  // 8 rapid structuring transfers from a single attacker
  const attacker = participants[0];
  const victims = participants.slice(1);
  for (let i = 0; i < 8; i++) {
    steps.push({
      from: attacker,
      to: pick(victims),
      amount: randInt(2200, 4900),
      reference: `SIM:STRUCT Split wire #${i + 1} (sub-threshold)`,
      label: "STRUCTURING",
      isLegit: false,
    });
  }

  // Shuffle so legit and fraud are interleaved
  return steps.sort(() => Math.random() - 0.5);
}

/**
 * HIGH-VALUE DRAIN — 15 transactions.
 * Mix of normal-sized transfers plus 3 high-value drain attempts.
 */
function buildHighValueSteps(participants) {
  const steps = [];

  for (let i = 0; i < 12; i++) {
    const from = pick(participants);
    const to = pick(participants.filter((p) => p.user._id.toString() !== from.user._id.toString()));
    if (!to) continue;
    steps.push({
      from, to,
      amount: randInt(50, 2500),
      reference: pick(["Invoice payment", "Utilities", "Loan instalment", "Freelance fee", "Subscription"]),
      label: "LEGIT",
      isLegit: true,
    });
  }

  // 3 high-value drain attempts (critical threshold)
  const attacker = participants[0];
  const target = participants[participants.length - 1];
  for (let i = 0; i < 3; i++) {
    steps.push({
      from: attacker,
      to: target,
      amount: randInt(11000, 25000),
      reference: `SIM:DRAIN Urgent offshore liquidation #${i + 1}`,
      label: "HIGH_VALUE_DRAIN",
      isLegit: false,
    });
  }

  return steps.sort(() => Math.random() - 0.5);
}

/**
 * MULE RING — 25 transactions.
 * Mix of legit peer transfers plus a 6-hop circular mule chain run twice.
 */
function buildMuleRingSteps(participants) {
  const steps = [];

  for (let i = 0; i < 13; i++) {
    const from = pick(participants);
    const to = pick(participants.filter((p) => p.user._id.toString() !== from.user._id.toString()));
    if (!to) continue;
    steps.push({
      from, to,
      amount: randInt(80, 900),
      reference: pick(["Coffee refund", "Weekend trip", "Event tickets", "Charity", "Book club"]),
      label: "LEGIT",
      isLegit: true,
    });
  }

  // 6-hop ring × 2
  const ring = participants.slice(0, Math.min(6, participants.length));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < ring.length; i++) {
      const from = ring[i];
      const to = ring[(i + 1) % ring.length];
      steps.push({
        from, to,
        amount: randInt(4800, 7500),
        reference: `SIM:MULE Ring hop ${i + 1}/6 pass ${pass + 1}`,
        label: "MULE_HOP",
        isLegit: false,
      });
    }
  }

  return steps.sort(() => Math.random() - 0.5);
}

/**
 * RAPID VELOCITY BURST — 30 transactions from one account in quick succession.
 * 20 legitimate background transfers + 10 machine-gun bursts from attacker.
 */
function buildVelocityBurstSteps(participants) {
  const steps = [];

  for (let i = 0; i < 20; i++) {
    const from = pick(participants.slice(1));
    const to = pick(participants.filter((p) => p.user._id.toString() !== from.user._id.toString()));
    if (!to) continue;
    steps.push({
      from, to,
      amount: randInt(50, 1500),
      reference: pick(["Peer payment", "Market vendor", "School fees", "Medical split", "Utilities"]),
      label: "LEGIT",
      isLegit: true,
    });
  }

  const attacker = participants[0];
  for (let i = 0; i < 10; i++) {
    const to = pick(participants.filter((p) => p.user._id.toString() !== attacker.user._id.toString()));
    steps.push({
      from: attacker,
      to,
      amount: randInt(800, 3500),
      reference: `SIM:VELOCITY Burst tx #${i + 1}`,
      label: "VELOCITY_BURST",
      isLegit: false,
    });
  }

  // Keep fraud steps at the end so velocity accumulates (don't shuffle)
  return steps;
}

/**
 * COORDINATED MULTI-ACTOR ATTACK — 35 transactions.
 * 5 colluding accounts all drain simultaneously toward one mule account.
 * Legit transfers sprinkled throughout.
 */
function buildCoordinatedAttackSteps(participants) {
  const steps = [];

  for (let i = 0; i < 15; i++) {
    const from = pick(participants);
    const to = pick(participants.filter((p) => p.user._id.toString() !== from.user._id.toString()));
    if (!to) continue;
    steps.push({
      from, to,
      amount: randInt(100, 2000),
      reference: pick(["Group dinner", "Team subscription", "Office supplies", "Holiday fund", "Transport"]),
      label: "LEGIT",
      isLegit: true,
    });
  }

  const mule = participants[participants.length - 1];
  const colluders = participants.slice(0, Math.min(5, participants.length - 1));

  for (const actor of colluders) {
    for (let j = 0; j < 4; j++) {
      steps.push({
        from: actor,
        to: mule,
        amount: randInt(5500, 14000),
        reference: `SIM:COORD Actor drain wave ${j + 1} from ${actor.user.email.split("@")[0]}`,
        label: "COORDINATED_DRAIN",
        isLegit: false,
      });
    }
  }

  return steps.sort(() => Math.random() - 0.5);
}

// ─── Scenario Registry ──────────────────────────────────────────────────────

const SCENARIOS = {
  structuring: {
    name: "Structuring / Smurfing",
    summary:
      "20 mixed transactions: 12 legit + 8 rapid sub-threshold structuring transfers. Auto-defense: card freeze + daily limit reduction on velocity breach.",
    buildSteps: buildStructuringSteps,
  },
  high_value_drain: {
    name: "High-Value Account Drain",
    summary:
      "15 mixed transactions: 12 legit + 3 large drain attempts ($11k–$25k). Auto-defense: instant wallet freeze + auto-escalation to admin on critical alert.",
    buildSteps: buildHighValueSteps,
  },
  mule_ring: {
    name: "Mule Ring Network",
    summary:
      "25 mixed transactions: 13 legit + 12 circular mule-ring hops across 6 accounts. Auto-defense: card freeze on high-severity hops.",
    buildSteps: buildMuleRingSteps,
  },
  velocity_burst: {
    name: "Rapid Velocity Burst",
    summary:
      "30 transactions: 20 legit background + 10 machine-gun bursts from one attacker. Auto-defense: daily limit slashed to $500 + card freeze on velocity breach.",
    buildSteps: buildVelocityBurstSteps,
  },
  coordinated_attack: {
    name: "Coordinated Multi-Actor Attack",
    summary:
      "35 mixed transactions: 15 legit + 20 from 5 colluding accounts draining a mule wallet. Auto-defense: sequential wallet freezes + auto-escalation for each critical actor.",
    buildSteps: buildCoordinatedAttackSteps,
  },
};

// ─── Route Handler ───────────────────────────────────────────────────────────

export const runSimulation = async (req, res, next) => {
  try {
    const { scenario } = req.body;
    const config = SCENARIOS[scenario];

    if (!config) {
      return res.status(400).json({
        message: `Invalid scenario. Valid options: ${Object.keys(SCENARIOS).join(", ")}.`,
        validScenarios: Object.entries(SCENARIOS).map(([key, s]) => ({ key, name: s.name, summary: s.summary })),
      });
    }

    // Gather active customer wallets as participants
    let customers = await User.find({ role: "customer", status: "active" })
      .select("fullName email")
      .sort({ createdAt: 1 });

    let wallets = await Wallet.find({ userId: { $in: customers.map((c) => c._id) } });

    let participants = customers
      .map((user) => ({
        user,
        wallet: wallets.find((w) => w.userId.toString() === user._id.toString()),
      }))
      .filter((p) => p.wallet);

    // If fewer than 6 accounts exist in a fresh/cleaned DB, automatically provision simulated test accounts!
    if (participants.length < 6) {
      const bcrypt = (await import("bcryptjs")).default;
      const defaultHash = await bcrypt.hash("Password123!", 10);
      const neededCount = 6 - participants.length;

      const simProfiles = [
        { fullName: "Cyber Phantom (Sim Actor 1)", email: `actor1_sim_${Date.now()}@fraudshield.demo`, region: "North America" },
        { fullName: "Mule Node Alpha (Sim Actor 2)", email: `mule_alpha_${Date.now()}@fraudshield.demo`, region: "Europe" },
        { fullName: "Liquidity Source (Sim Actor 3)", email: `liquidity_${Date.now()}@fraudshield.demo`, region: "Asia Pacific" },
        { fullName: "Smurf Runner 4 (Sim Actor 4)", email: `smurf_runner_${Date.now()}@fraudshield.demo`, region: "Latin America" },
        { fullName: "Offshore Vault (Sim Actor 5)", email: `offshore_${Date.now()}@fraudshield.demo`, region: "Middle East & Africa" },
        { fullName: "Retail Victim (Sim Actor 6)", email: `victim_${Date.now()}@fraudshield.demo`, region: "North America" },
      ];

      for (let i = 0; i < neededCount; i++) {
        const profile = simProfiles[i % simProfiles.length];
        const newUser = await User.create({
          fullName: profile.fullName,
          email: profile.email,
          passwordHash: defaultHash,
          role: "customer",
          status: "active",
          region: profile.region,
        });

        const newWallet = await Wallet.create({
          userId: newUser._id,
          accountNumber: "SIM" + Math.floor(10000000 + Math.random() * 90000000),
          balance: 25000,
          isFrozen: false,
        });

        participants.push({ user: newUser, wallet: newWallet });
      }
    }

    const steps = config.buildSteps(participants);

    // ── Run all steps ──
    let transactionsCreated = 0;
    let alertsTriggered = 0;
    let casesOpened = 0;
    let defensesFired = 0;
    const stepResults = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const result = await executeStep({
        scenario,
        stepIndex: i,
        totalSteps: steps.length,
        from: step.from,
        to: step.to,
        amount: step.amount,
        reference: step.reference,
        label: step.label,
        isLegit: step.isLegit,
      });

      transactionsCreated += 1;
      alertsTriggered += result.flags.length;
      if (result.openedCase) casesOpened += 1;
      if (result.defenseActions.length > 0) defensesFired += 1;

      stepResults.push({
        step: i + 1,
        label: step.label,
        isLegit: step.isLegit,
        amount: step.amount,
        status: result.isFlagged ? "flagged" : "completed",
        flags: result.flags.map((f) => f.rule),
        defenseActions: result.defenseActions,
        caseNumber: result.openedCase?.caseNumber || null,
      });

      // Small yield to avoid event loop starvation on large batches
      if (i % 5 === 0) await sleep(0);
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: "SIMULATOR_RUN",
      targetEntity: "Simulator",
      targetId: scenario,
      metadata: { scenario, transactionsCreated, alertsTriggered, casesOpened, defensesFired },
    });

    broadcastThreatEvent("simulator_complete", {
      scenario,
      name: config.name,
      transactionsCreated,
      alertsTriggered,
      casesOpened,
      defensesFired,
    });

    res.status(201).json({
      scenario,
      name: config.name,
      summary: config.summary,
      transactionsCreated,
      alertsTriggered,
      casesOpened,
      defensesFired,
      steps: stepResults,
    });
  } catch (error) {
    next(error);
  }
};

// Return available scenario metadata without running anything
export const listScenarios = (_req, res) => {
  const list = Object.entries(SCENARIOS).map(([key, s]) => ({
    key,
    name: s.name,
    summary: s.summary,
  }));
  res.json({ scenarios: list });
};
