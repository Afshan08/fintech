import { Alert } from "../models/Alert.js";
import { InvestigationCase } from "../models/InvestigationCase.js";
import { Transaction } from "../models/Transaction.js";

export const evaluateFraudRules = async ({ senderUserId, amount }) => {
  const flags = [];

  // Rule 1: High Value Threshold (> $10,000)
  if (amount >= 10000) {
    flags.push({
      rule: "HIGH_VALUE_THRESHOLD",
      severity: "critical",
      description: `High transfer amount of $${amount.toLocaleString()} exceeds threshold ($10,000)`,
    });
  } else if (amount >= 5000) {
    flags.push({
      rule: "ELEVATED_AMOUNT",
      severity: "high",
      description: `Elevated transfer amount of $${amount.toLocaleString()}`,
    });
  }

  // Rule 2: Rapid Velocity Check (> 3 transfers in the last 60 seconds)
  const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
  const recentTxCount = await Transaction.countDocuments({
    senderUserId,
    createdAt: { $gte: oneMinuteAgo },
  });

  if (recentTxCount >= 3) {
    flags.push({
      rule: "RAPID_VELOCITY",
      severity: "high",
      description: `Rapid transaction velocity detected: ${recentTxCount + 1} transfers within 60 seconds`,
    });
  }

  return flags;
};

export const handleFraudAlertsAndCases = async ({ transaction, flags }) => {
  if (!flags || flags.length === 0) return null;

  const highestSeverity = flags.some((f) => f.severity === "critical")
    ? "critical"
    : flags.some((f) => f.severity === "high")
    ? "high"
    : "medium";

  const createdAlerts = [];
  for (const flag of flags) {
    const alert = await Alert.create({
      transactionId: transaction._id,
      userId: transaction.senderUserId,
      severity: flag.severity,
      ruleTriggered: flag.rule,
      description: flag.description,
      status: "new",
    });
    createdAlerts.push(alert);
  }

  // Automatically open or link to an investigation case
  const caseNumber = `CASE-${Date.now().toString().slice(-6)}`;
  const priority = highestSeverity === "critical" ? "high" : highestSeverity === "high" ? "medium" : "low";

  const invCase = await InvestigationCase.create({
    caseNumber,
    targetUserId: transaction.senderUserId,
    status: "open",
    priority,
    alerts: createdAlerts.map((a) => a._id),
    notes: [
      {
        analystId: transaction.senderUserId,
        analystName: "System Automation",
        text: `Automated case generated from rules: ${flags.map((f) => f.rule).join(", ")}`,
        timestamp: new Date(),
      },
    ],
    outcome: "pending",
  });

  // Link alerts to case
  await Alert.updateMany(
    { _id: { $in: createdAlerts.map((a) => a._id) } },
    { status: "linked_to_case" }
  );

  return invCase;
};
