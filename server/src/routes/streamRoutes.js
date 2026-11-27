import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { addClient } from "../services/threatStream.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "fraudshield_secret_key_2026";

router.get("/threats", async (req, res) => {
  try {
    let token = req.query.token;
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ message: "Authentication token required" });
    }

    const decoded = jwt.verify(String(token), JWT_SECRET);
    const user = await User.findById(decoded.id).select("-passwordHash");
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Account is suspended" });
    }

    if (!["analyst", "admin"].includes(user.role)) {
      return res.status(403).json({
        message: `Forbidden: role '${user.role}' is not authorized for threat stream`,
      });
    }

    req.user = user;
    addClient(req, res);
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token", error: error.message });
  }
});

export default router;
