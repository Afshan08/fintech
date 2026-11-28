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
import { EscalationRequest } from "./models/EscalationRequest.js";
import { ComplaintTicket } from "./models/ComplaintTicket.js";
import { LoginAttempt } from "./models/LoginAttempt.js";
import { PasswordReset } from "./models/PasswordReset.js";
import { ensureDefaultRules } from "./services/fraudEngine.js";

dotenv.config();

/**
 * Reset all user activity, transactions, alerts, and cases while
 * establishing clean foundational accounts for demonstration.
 */
export const resetToCleanDemo = async () => {
  console.log("🧹 Wiping all transactional, alert, case, and login data...");

  await Promise.all([
    User.deleteMany({}),
    Wallet.deleteMany({}),
    Transaction.deleteMany({}),
    Alert.deleteMany({}),
    InvestigationCase.deleteMany({}),
    AuditLog.deleteMany({}),
    FraudRule.deleteMany({}),
    SavingsVault.deleteMany({}),
    EscalationRequest.deleteMany({}),
    ComplaintTicket.deleteMany({}),
    LoginAttempt.deleteMany({}),
    PasswordReset.deleteMany({}),
  ]);

  // Re-establish clean default fraud detection rules
  await ensureDefaultRules();

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("Password123!", salt);

  console.log("🌱 Establishing baseline Administrator, Lead Analyst, and Demo Customer...");

  // 1. System Administrator (Privileged)
  const admin = await User.create({
    fullName: "Marcus Vance (System Admin)",
    email: "admin@fraudshield.demo",
    passwordHash,
    role: "admin",
    status: "active",
    region: "North America",
  });

  // 2. Lead Security Analyst (Privileged)
  const analyst = await User.create({
    fullName: "Elena Rostova (Lead Analyst)",
    email: "analyst@fraudshield.demo",
    passwordHash,
    role: "analyst",
    status: "active",
    region: "Europe",
  });

  // 3. Clean Primary Demo Customer
  const customer = await User.create({
    fullName: "Alex Rivera (Demo Customer)",
    email: "customer@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "North America",
  });

  // 4. Recipient Customer for quick testing
  const recipient = await User.create({
    fullName: "Sarah Jenkins (Verified Recipient)",
    email: "sarah@fraudshield.demo",
    passwordHash,
    role: "customer",
    status: "active",
    region: "Europe",
  });

  // Baseline Wallets
  await Wallet.create({
    userId: admin._id,
    currency: "USD",
    balance: 100000,
    accountNumber: "ACC10000001",
    isFrozen: false,
  });

  await Wallet.create({
    userId: analyst._id,
    currency: "USD",
    balance: 5000,
    accountNumber: "ACC10000002",
    isFrozen: false,
  });

  await Wallet.create({
    userId: customer._id,
    currency: "USD",
    balance: 25000,
    accountNumber: "ACC10009842",
    isFrozen: false,
    cardFrozen: false,
    dailyLimit: 5000,
  });

  await Wallet.create({
    userId: recipient._id,
    currency: "USD",
    balance: 8500,
    accountNumber: "ACC10007719",
    isFrozen: false,
    cardFrozen: false,
    dailyLimit: 5000,
  });

  await AuditLog.create({
    actorId: admin._id,
    actorRole: "admin",
    action: "SYSTEM_INITIALIZED",
    targetEntity: "System",
    targetId: "GLOBAL",
    metadata: { version: "2.0.0", state: "CLEAN_DEMO" },
  });

  console.log("✨ Clean demo database ready!");
  console.log("=========================================");
  console.log("Customer: customer@fraudshield.demo / Password123!");
  console.log("Analyst:  analyst@fraudshield.demo  / Password123!");
  console.log("Admin:    admin@fraudshield.demo    / Password123!");
  console.log("=========================================");
};

if (process.argv[1].endsWith("cleanReset.js")) {
  let mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    const mongod = await MongoMemoryServer.create();
    mongoUri = mongod.getUri();
  }
  await mongoose.connect(mongoUri);
  await resetToCleanDemo();
  await mongoose.disconnect();
  process.exit(0);
}
