import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { MongoMemoryServer } from "mongodb-memory-server";

import { User } from "./models/User.js";
import { Wallet } from "./models/Wallet.js";
import { Transaction } from "./models/Transaction.js";
import { Alert } from "./models/Alert.js";
import { InvestigationCase } from "./models/InvestigationCase.js";
import { AuditLog } from "./models/AuditLog.js";
import { FraudRule } from "./models/FraudRule.js";
import { SavingsVault } from "./models/SavingsVault.js";
import { ensureDefaultRules } from "./services/fraudEngine.js";

dotenv.config();

export const seedDatabase = async () => {
  console.log("🌱 Starting FraudShield Database Seeding...");

  // Clear existing collections
  await Promise.all([
    User.deleteMany({}),
    Wallet.deleteMany({}),
    Transaction.deleteMany({}),
    Alert.deleteMany({}),
    InvestigationCase.deleteMany({}),
    AuditLog.deleteMany({}),
    FraudRule.deleteMany({}),
    SavingsVault.deleteMany({}),
  ]);

  await ensureDefaultRules();

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("Password123!", salt);

  // 1. Create Users
  const customer1 = await User.create({
    fullName: "Alex Rivera (Demo Customer)",
    email: "customer@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "North America",
  });

  const customer2 = await User.create({
    fullName: "Sarah Jenkins (Recipient)",
    email: "sarah@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "Europe",
  });

  const customer3 = await User.create({
    fullName: "Kenji Sato",
    email: "kenji@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "Asia Pacific",
  });

  const customer4 = await User.create({
    fullName: "Camila Gomez",
    email: "camila@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "Latin America",
  });

  const customer5 = await User.create({
    fullName: "Tariq Mansoor",
    email: "tariq@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "Middle East & Africa",
  });

  const analyst = await User.create({
    fullName: "Elena Rostova (Lead Analyst)",
    email: "analyst@fraudshield.demo",
    passwordHash,
    role: "analyst",
    status: "active",
    region: "Europe",
  });

  const admin = await User.create({
    fullName: "Marcus Vance (System Admin)",
    email: "admin@fraudshield.demo",
    passwordHash,
    role: "admin",
    status: "active",
    region: "North America",
  });

  // 2. Create Wallets
  const wallet1 = await Wallet.create({
    userId: customer1._id,
    currency: "USD",
    balance: 24500,
    accountNumber: "ACC10009842",
    isFrozen: false,
  });

  const wallet2 = await Wallet.create({
    userId: customer2._id,
    currency: "USD",
    balance: 8500,
    accountNumber: "ACC10007719",
    isFrozen: false,
  });

  await Wallet.create({
    userId: customer3._id,
    currency: "USD",
    balance: 12000,
    accountNumber: "ACC10004455",
    isFrozen: false,
  });

  await Wallet.create({
    userId: customer4._id,
    currency: "USD",
    balance: 4300,
    accountNumber: "ACC10003322",
    isFrozen: false,
  });

  await Wallet.create({
    userId: customer5._id,
    currency: "USD",
    balance: 19500,
    accountNumber: "ACC10009988",
    isFrozen: false,
  });

  // 3. Create Sample Transactions
  const normalTx = await Transaction.create({
    senderWalletId: wallet1._id,
    receiverWalletId: wallet2._id,
    senderUserId: customer1._id,
    receiverUserId: customer2._id,
    amount: 350,
    type: "transfer",
    status: "completed",
    reference: "Monthly groceries split",
    createdAt: new Date(Date.now() - 48 * 3600 * 1000),
  });

  const suspiciousTx = await Transaction.create({
    senderWalletId: wallet1._id,
    receiverWalletId: wallet2._id,
    senderUserId: customer1._id,
    receiverUserId: customer2._id,
    amount: 14200,
    type: "transfer",
    status: "flagged",
    reference: "Urgent wire remittance overseas",
    createdAt: new Date(Date.now() - 2 * 3600 * 1000),
  });

  // 4. Create Alert for Suspicious Transaction
  const alert1 = await Alert.create({
    transactionId: suspiciousTx._id,
    userId: customer1._id,
    severity: "critical",
    ruleTriggered: "HIGH_VALUE_THRESHOLD",
    description: "High transfer amount of $14,200 exceeds policy threshold ($10,000)",
    status: "linked_to_case",
  });

  const alert2 = await Alert.create({
    transactionId: suspiciousTx._id,
    userId: customer1._id,
    severity: "medium",
    ruleTriggered: "UNUSUAL_HOURS_ACTIVITY",
    description: "Transaction initiated outside normal regional activity window",
    status: "linked_to_case",
  });

  // 5. Create Investigation Case
  const invCase = await InvestigationCase.create({
    caseNumber: "CASE-894102",
    targetUserId: customer1._id,
    assignedTo: analyst._id,
    status: "under_review",
    priority: "high",
    alerts: [alert1._id, alert2._id],
    notes: [
      {
        analystId: analyst._id,
        analystName: "Elena Rostova",
        text: "Automated alert triggered for high-value transfer ($14,200). Escalating for customer verification.",
        timestamp: new Date(Date.now() - 90 * 60 * 1000),
      },
    ],
    outcome: "pending",
  });

  // 6. Create System Audit Logs
  await AuditLog.create([
    {
      actorId: admin._id,
      actorRole: "admin",
      action: "SYSTEM_INITIALIZED",
      targetEntity: "System",
      targetId: "GLOBAL",
      metadata: { version: "1.0.0" },
    },
    {
      actorId: customer1._id,
      actorRole: "customer",
      action: "TRANSFER_FLAGGED_BY_FRAUD_ENGINE",
      targetEntity: "Transaction",
      targetId: suspiciousTx._id.toString(),
      metadata: { amount: 14200, flags: ["HIGH_VALUE_THRESHOLD"] },
    },
    {
      actorId: analyst._id,
      actorRole: "analyst",
      action: "CASE_ASSIGNED",
      targetEntity: "InvestigationCase",
      targetId: invCase._id.toString(),
      metadata: { caseNumber: "CASE-894102" },
    },
  ]);

  console.log("✅ Seed completed successfully!");
  console.log("-----------------------------------------");
  console.log("Test Credentials:");
  console.log("Customer: customer@fraudshield.demo / Password123!");
  console.log("Analyst:  analyst@fraudshield.demo  / Password123!");
  console.log("Admin:    admin@fraudshield.demo    / Password123!");
  console.log("-----------------------------------------");
};

// If run directly via node seed.js
if (process.argv[1].endsWith("seed.js")) {
  let mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    const mongod = await MongoMemoryServer.create();
    mongoUri = mongod.getUri();
  }
  await mongoose.connect(mongoUri);
  await seedDatabase();
  process.exit(0);
}
