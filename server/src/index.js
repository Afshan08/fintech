import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import authRoutes from "./routes/authRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import caseRoutes from "./routes/caseRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import streamRoutes from "./routes/streamRoutes.js";
import simulatorRoutes from "./routes/simulatorRoutes.js";
import { seedDatabase } from "./seed.js";
import { ensureDefaultRules } from "./services/fraudEngine.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "FraudShield API",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/wallets", walletRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/cases", caseRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/stream", streamRoutes);
app.use("/api/simulator", simulatorRoutes);
app.use("/api", transactionRoutes);

// Centralized error handling
app.use((err, req, res, next) => {
  console.error("Internal Error:", err);
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

// MongoDB Connection & Startup
const startServer = async () => {
  try {
    let mongoUri = process.env.MONGO_URI;

    if (!mongoUri) {
      console.log("⚡ No MONGO_URI provided in env. Spawning in-memory MongoDB server...");
      const mongod = await MongoMemoryServer.create();
      mongoUri = mongod.getUri();
      console.log(`📦 In-Memory MongoDB running at: ${mongoUri}`);
    }

    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB successfully");

    // Seed test data if database is empty
    const { User } = await import("./models/User.js");
    const count = await User.countDocuments();
    if (count === 0) {
      console.log("⚡ Database is empty. Seeding demo accounts and cases...");
      await seedDatabase();
    } else {
      await ensureDefaultRules();
    }

    app.listen(PORT, () => {
      console.log(`🚀 FraudShield API Server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
