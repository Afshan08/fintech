import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";
import { generateToken } from "../middleware/auth.js";
import { logAuditEvent } from "../services/auditService.js";

const MIDDLE_EAST_TIMEZONES = new Set([
  "Asia/Dubai", "Asia/Riyadh", "Asia/Qatar", "Asia/Kuwait", "Asia/Bahrain",
  "Asia/Muscat", "Asia/Baghdad", "Asia/Tehran", "Asia/Jerusalem", "Asia/Amman",
  "Asia/Beirut", "Asia/Damascus", "Asia/Aden",
]);

const LATIN_AMERICA_ZONES = [
  "America/Sao_Paulo", "America/Buenos_Aires", "America/Argentina", "America/Mexico_City",
  "America/Bogota", "America/Lima", "America/Santiago", "America/Caracas",
  "America/Montevideo", "America/Asuncion", "America/La_Paz", "America/Guayaquil",
  "America/Havana", "America/Guatemala", "America/Costa_Rica", "America/Panama",
  "America/Santo_Domingo", "America/Managua", "America/Tegucigalpa", "America/El_Salvador",
];

const detectRegionFromTimezone = (timezone) => {
  if (!timezone || typeof timezone !== "string") return "North America";
  if (MIDDLE_EAST_TIMEZONES.has(timezone) || timezone.startsWith("Africa/")) {
    return "Middle East & Africa";
  }
  if (timezone.startsWith("Europe/")) return "Europe";
  if (timezone.startsWith("Asia/") || timezone.startsWith("Australia/") || timezone.startsWith("Pacific/") || timezone.startsWith("Indian/")) {
    return "Asia Pacific";
  }
  if (LATIN_AMERICA_ZONES.some((prefix) => timezone.startsWith(prefix))) {
    return "Latin America";
  }
  if (timezone.startsWith("America/")) return "North America";
  return "North America";
};

export const register = async (req, res, next) => {
  try {
    const { fullName, email, password, role, timezone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "Full name, email, and password are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const detectedRegion = detectRegionFromTimezone(timezone);

    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: role && ["customer", "analyst", "admin"].includes(role) ? role : "customer",
      region: detectedRegion,
    });

    // Create wallet for customer
    const accountNumber = "ACC" + Math.floor(10000000 + Math.random() * 90000000);
    const wallet = await Wallet.create({
      userId: user._id,
      accountNumber,
      balance: 1000, // starting balance for demo
    });

    await logAuditEvent({
      actorId: user._id,
      actorRole: user.role,
      action: "USER_REGISTERED",
      targetEntity: "User",
      targetId: user._id.toString(),
      metadata: { email: user.email, role: user.role },
    });

    const token = generateToken(user);
    res.status(201).json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        region: user.region || "North America",
      },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Account is suspended. Please contact administrator." });
    }

    const wallet = await Wallet.findOne({ userId: user._id });
    const token = generateToken(user);

    await logAuditEvent({
      actorId: user._id,
      actorRole: user.role,
      action: "USER_LOGIN",
      targetEntity: "User",
      targetId: user._id.toString(),
      metadata: { email: user.email },
    });

    res.json({
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        region: user.region || "North America",
      },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    const wallet = await Wallet.findOne({ userId: user._id });
    res.json({
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        region: user.region || "North America",
      },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};
