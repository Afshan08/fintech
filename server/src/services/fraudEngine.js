import { Alert } from "../models/Alert.js";
import { FraudRule } from "../models/FraudRule.js";
import { InvestigationCase } from "../models/InvestigationCase.js";
import { Transaction } from "../models/Transaction.js";
import { broadcastThreatEvent } from "./threatStream.js";

export const DEFAULT_FRAUD_RULES = [
  {
    key: "HIGH_VALUE_THRESHOLD",
    name: "High Value Threshold",
    description: "Flags transfers meeting or exceeding $10,000",
    ruleType: "amount_threshold",
    thresholdValue: 10000,
    windowSeconds: 60,
    severity: "critical",
    enabled: true,
  },
  {
    key: "ELEVATED_AMOUNT",
    name: "Elevated Amount",
    description: "Flags transfers meeting or exceeding $5,000",
    ruleType: "amount_threshold",
    thresholdValue: 5000,
    windowSeconds: 60,
    severity: "high",
    enabled: true,
  },
  {
    key: "RAPID_VELOCITY",
    name: "Rapid Velocity",
    description: "Flags accounts initiating 3 or more transfers within 60 seconds",
    ruleType: "velocity",
    thresholdValue: 3,
    windowSeconds: 60,
    severity: "high",
    enabled: true,
  },
];

/**
 * Seed default fraud rules if the FraudRule collection is empty.
 */
export const ensureDefaultRules = async () => {
  const count = await FraudRule.countDocuments();
  if (count === 0) {
    await FraudRule.insertMany(DEFAULT_FRAUD_RULES);
  }
};

export const evaluateFraudRules = async ({ senderUserId, amount }) => {
  const flags = [];
  const enabledRules = await FraudRule.find({ enabled: true });

  // 1. Amount threshold rules: sort descending and trigger highest matching threshold
  const amountRules = enabledRules
    .filter((r) => r.ruleType === "amount_threshold")
    .sort((a, b) => b.thresholdValue - a.thresholdValue);

  const matchedAmountRule = amountRules.find((r) => amount >= r.thresholdValue);
  if (matchedAmountRule) {
    flags.push({
      rule: matchedAmountRule.key,
      severity: matchedAmountRule.severity,
      description: `${matchedAmountRule.name}: $${amount.toLocaleString()} exceeds threshold ($${matchedAmountRule.thresholdValue.toLocaleString()})`,
    });
  }

  // 2. Velocity rules: count recent transactions by senderUserId within windowSeconds
  const velocityRules = enabledRules.filter((r) => r.ruleType === "velocity");
  for (const rule of velocityRules) {
    const windowSec = rule.windowSeconds || 60;
    const windowStart = new Date(Date.now() - windowSec * 1000);
    const recentTxCount = await Transaction.countDocuments({
      senderUserId,
      createdAt: { $gte: windowStart },
    });

    if (recentTxCount >= rule.thresholdValue) {
      flags.push({
        rule: rule.key,
        severity: rule.severity,
        description: `${rule.name}: ${recentTxCount + 1} transfers within ${windowSec}s (threshold ${rule.thresholdValue})`,
      });
    }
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

    broadcastThreatEvent("alert_created", {
      alertId: alert._id,
      transactionId: transaction._id,
      userId: transaction.senderUserId,
      severity: alert.severity,
      ruleTriggered: alert.ruleTriggered,
      description: alert.description,
      amount: transaction.amount,
    });
  }

  const caseNumber = `CASE-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
  const priority =
    highestSeverity === "critical" ? "high" : highestSeverity === "high" ? "medium" : "low";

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

  await Alert.updateMany(
    { _id: { $in: createdAlerts.map((a) => a._id) } },
    { status: "linked_to_case" }
  );

  broadcastThreatEvent("case_created", {
    caseId: invCase._id,
    caseNumber: invCase.caseNumber,
    targetUserId: invCase.targetUserId,
    priority: invCase.priority,
    alertCount: createdAlerts.length,
    rules: flags.map((f) => f.rule),
  });

  return invCase;
};
