import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Wallet } from "../models/Wallet.js";
import { LoginAttempt } from "../models/LoginAttempt.js";
import { PasswordReset } from "../models/PasswordReset.js";
import { generateToken } from "../middleware/auth.js";
import { logAuditEvent } from "../services/auditService.js";
import { sendOtpEmail, sendIpBlacklistEmail } from "../services/emailService.js";

const MAX_ATTEMPTS = 3;
const LOCKOUT_DAYS = 3;
const OTP_TTL_MIN = 15;

// ── Password strength regex (min 8 chars, 1 upper, 1 lower, 1 digit, 1 special) ──
const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;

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
  if (MIDDLE_EAST_TIMEZONES.has(timezone) || timezone.startsWith("Africa/")) return "Middle East & Africa";
  if (timezone.startsWith("Europe/")) return "Europe";
  if (timezone.startsWith("Asia/") || timezone.startsWith("Australia/") || timezone.startsWith("Pacific/") || timezone.startsWith("Indian/")) return "Asia Pacific";
  if (LATIN_AMERICA_ZONES.some((prefix) => timezone.startsWith(prefix))) return "Latin America";
  if (timezone.startsWith("America/")) return "North America";
  return "North America";
};

/** Derive the caller's real IP, respecting reverse-proxy headers. */
function getIp(req) {
  return (
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown"
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────────────────────────────────────────
export const register = async (req, res, next) => {
  try {
    const { fullName, email, password, role, timezone } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "Full name, email, and password are required" });
    }

    // Password strength enforcement
    if (!STRONG_PASSWORD.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character (e.g. !@#$%).",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const detectedRegion = detectRegionFromTimezone(timezone);

    // Public registration strictly creates customers only
    const user = await User.create({
      fullName,
      email: email.toLowerCase().trim(),
      passwordHash,
      role: "customer",
      region: detectedRegion,
    });

    const accountNumber = "ACC" + Math.floor(10000000 + Math.random() * 90000000);
    const wallet = await Wallet.create({ userId: user._id, accountNumber, balance: 1000 });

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
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, status: user.status, region: user.region },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN  (with attempt tracking + IP blacklist)
// ─────────────────────────────────────────────────────────────────────────────
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ip = getIp(req);

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // 1. Check if this IP is currently blacklisted for this email
    const existing = await LoginAttempt.findOne({ email: email.toLowerCase(), ip });
    if (existing?.lockedUntil && existing.lockedUntil > new Date()) {
      const unlockStr = existing.lockedUntil.toUTCString();
      return res.status(429).json({
        message: `This IP address has been blacklisted after multiple failed login attempts. Access is blocked until ${unlockStr}. Please sign in from a different device or network.`,
        lockedUntil: existing.lockedUntil,
      });
    }

    // 2. Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    const isMatch = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !isMatch) {
      // Record failed attempt
      const lock = await LoginAttempt.findOneAndUpdate(
        { email: email.toLowerCase(), ip },
        { $inc: { attempts: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      const remaining = MAX_ATTEMPTS - lock.attempts;

      if (lock.attempts >= MAX_ATTEMPTS) {
        // Blacklist the IP for 3 days
        const lockedUntil = new Date(Date.now() + LOCKOUT_DAYS * 24 * 60 * 60 * 1000);
        await LoginAttempt.findByIdAndUpdate(lock._id, { $set: { lockedUntil, notifiedAt: new Date() } });

        // Freeze virtual card of the account being attacked (if it exists)
        if (user) {
          await Wallet.findOneAndUpdate({ userId: user._id }, { $set: { cardFrozen: true } });

          // Fire and forget email (don't block the HTTP response)
          sendIpBlacklistEmail({
            to: user.email,
            fullName: user.fullName,
            ip,
            unlockedAt: lockedUntil,
          }).catch((e) => console.error("[emailService] blacklist email failed:", e));

          await logAuditEvent({
            actorId: user._id,
            actorRole: user.role,
            action: "LOGIN_IP_BLACKLISTED",
            targetEntity: "User",
            targetId: user._id.toString(),
            metadata: { ip, lockedUntil, attempts: lock.attempts },
          });
        }

        return res.status(429).json({
          message: `Too many failed attempts. This IP (${ip}) has been blacklisted for ${LOCKOUT_DAYS} days. A security alert has been sent to the account owner. Please use a different device or network.`,
          lockedUntil,
        });
      }

      return res.status(401).json({
        message: `Invalid credentials. ${remaining > 0 ? `${remaining} attempt${remaining === 1 ? "" : "s"} remaining before this IP is blacklisted.` : ""}`,
        attemptsRemaining: Math.max(0, remaining),
      });
    }

    // 3. Successful login — clear failed attempts for this IP+email
    await LoginAttempt.deleteOne({ email: email.toLowerCase(), ip });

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
      metadata: { email: user.email, ip },
    });

    res.json({
      token,
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, status: user.status, region: user.region || "North America" },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FORGOT PASSWORD — Step 1: Request OTP
// ─────────────────────────────────────────────────────────────────────────────
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    // Always respond 200 to prevent user enumeration
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.json({ message: "If that email is registered, a reset code has been sent." });
    }

    // Invalidate any existing OTPs for this user
    await PasswordReset.deleteMany({ userId: user._id });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(otp, salt);
    const expiresAt = new Date(Date.now() + OTP_TTL_MIN * 60 * 1000);

    await PasswordReset.create({ userId: user._id, email: user.email, otpHash, expiresAt });

    sendOtpEmail({ to: user.email, otp, fullName: user.fullName }).catch((e) =>
      console.error("[emailService] OTP send failed:", e)
    );

    await logAuditEvent({
      actorId: user._id,
      actorRole: user.role,
      action: "PASSWORD_RESET_REQUESTED",
      targetEntity: "User",
      targetId: user._id.toString(),
      metadata: { email: user.email },
    });

    res.json({ message: "If that email is registered, a reset code has been sent." });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RESET PASSWORD — Step 2: Verify OTP + set new password
// ─────────────────────────────────────────────────────────────────────────────
export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, OTP code, and new password are required" });
    }

    if (!STRONG_PASSWORD.test(newPassword)) {
      return res.status(400).json({
        message:
          "New password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character.",
      });
    }

    const record = await PasswordReset.findOne({
      email: email.toLowerCase(),
      used: false,
      expiresAt: { $gt: new Date() },
    });

    if (!record) {
      return res.status(400).json({ message: "Reset code is invalid or has expired. Please request a new one." });
    }

    const otpMatch = await bcrypt.compare(otp.trim(), record.otpHash);
    if (!otpMatch) {
      return res.status(400).json({ message: "Invalid reset code." });
    }

    // Mark OTP as used
    await PasswordReset.findByIdAndUpdate(record._id, { $set: { used: true } });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    const user = await User.findByIdAndUpdate(record.userId, { $set: { passwordHash } }, { new: true });

    if (!user) return res.status(404).json({ message: "User not found" });

    // Clear any login-attempt locks for this user
    await LoginAttempt.deleteMany({ email: email.toLowerCase() });

    await logAuditEvent({
      actorId: user._id,
      actorRole: user.role,
      action: "PASSWORD_RESET_COMPLETED",
      targetEntity: "User",
      targetId: user._id.toString(),
      metadata: { email: user.email },
    });

    res.json({ message: "Password reset successfully. You can now sign in with your new password." });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET ME
// ─────────────────────────────────────────────────────────────────────────────
export const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    const wallet = await Wallet.findOne({ userId: user._id });
    res.json({
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role, status: user.status, region: user.region || "North America" },
      wallet,
    });
  } catch (error) {
    next(error);
  }
};
