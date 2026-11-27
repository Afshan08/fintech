import nodemailer from "nodemailer";

/**
 * Creates a Nodemailer transporter from env vars.
 * Set in server/.env:
 *   EMAIL_HOST=smtp.gmail.com
 *   EMAIL_PORT=587
 *   EMAIL_USER=your-app@gmail.com
 *   EMAIL_PASS=your-gmail-app-password  (use Gmail App Password, not your real password)
 *   EMAIL_FROM="FraudShield Security <no-reply@fraudshield.demo>"
 */
const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER || "",
      pass: process.env.EMAIL_PASS || "",
    },
  });

const FROM = process.env.EMAIL_FROM || "FraudShield Security <no-reply@fraudshield.demo>";

/** Send OTP email for forgot-password. */
export const sendOtpEmail = async ({ to, otp, fullName }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("[emailService] EMAIL_USER/EMAIL_PASS not set — OTP email skipped. OTP:", otp);
    return;
  }
  const transporter = createTransporter();
  await transporter.sendMail({
    from: FROM,
    to,
    subject: "FraudShield — Your Password Reset Code",
    text: `Hi ${fullName},\n\nYour one-time password reset code is:\n\n  ${otp}\n\nThis code expires in 15 minutes. If you did not request a password reset, please ignore this email and your password will remain unchanged.\n\nFraudShield Security Team`,
    html: `
      <div style="font-family:sans-serif;max-width:420px;margin:auto;padding:32px 24px;background:#0f1117;color:#e5e7eb;border-radius:12px;border:1px solid #1f2937">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:20px">
          <span style="font-size:18px">🛡️</span>
          <span style="font-weight:700;font-size:15px;color:#f9fafb">FraudShield</span>
        </div>
        <h2 style="font-size:20px;font-weight:700;color:#f9fafb;margin:0 0 8px">Password Reset Code</h2>
        <p style="font-size:13px;color:#9ca3af;margin:0 0 24px">Hi ${fullName}, use the code below to reset your password. It expires in <strong>15 minutes</strong>.</p>
        <div style="background:#1f2937;border:1px dashed #374151;border-radius:8px;padding:20px;text-align:center;letter-spacing:0.25em;font-size:32px;font-weight:700;font-family:monospace;color:#60a5fa">${otp}</div>
        <p style="font-size:11px;color:#6b7280;margin-top:24px">If you did not request this, ignore this email. Your account is safe.</p>
      </div>`,
  });
};

/** Send security alert email when an IP is blacklisted after failed login attempts. */
export const sendIpBlacklistEmail = async ({ to, fullName, ip, unlockedAt }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn("[emailService] EMAIL_USER/EMAIL_PASS not set — blacklist email skipped for", to);
    return;
  }
  const transporter = createTransporter();
  const unlockStr = unlockedAt
    ? new Date(unlockedAt).toUTCString()
    : "72 hours from now";
  await transporter.sendMail({
    from: FROM,
    to,
    subject: "⚠️ FraudShield — Suspicious Login Attempt Detected",
    text: `Hi ${fullName},\n\nWe detected 3 consecutive failed login attempts on your FraudShield account from IP address: ${ip}\n\nFor your protection:\n• This IP has been blacklisted for 3 days (until ${unlockStr}).\n• Your virtual card has been temporarily frozen.\n• You can still sign in from a different device or network.\n\nIf this was you, please reset your password from a trusted device.\nIf this was NOT you, contact support immediately.\n\nFraudShield Security Team`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px 24px;background:#0f1117;color:#e5e7eb;border-radius:12px;border:1px solid #7f1d1d">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:20px">
          <span style="font-size:18px">🛡️</span>
          <span style="font-weight:700;font-size:15px;color:#f9fafb">FraudShield</span>
        </div>
        <h2 style="color:#fca5a5;font-size:18px;margin:0 0 8px">⚠️ Suspicious Login Attempt</h2>
        <p style="font-size:13px;color:#9ca3af;margin:0 0 20px">Hi <strong style="color:#f9fafb">${fullName}</strong>, we detected 3 consecutive failed login attempts on your account.</p>
        <div style="background:#1f2937;border-radius:8px;padding:16px;font-size:12px;color:#9ca3af;line-height:1.8">
          <div>🔴 <strong style="color:#f9fafb">Blocked IP:</strong> <code style="color:#f87171">${ip}</code></div>
          <div>🕒 <strong style="color:#f9fafb">Blacklisted until:</strong> ${unlockStr}</div>
          <div>❄️ <strong style="color:#f9fafb">Virtual card:</strong> Temporarily frozen</div>
        </div>
        <p style="font-size:12px;color:#9ca3af;margin-top:16px">You can still sign in from a <strong>different device or network</strong>. If this was not you, contact support immediately.</p>
        <p style="font-size:11px;color:#6b7280;margin-top:16px;border-top:1px solid #1f2937;padding-top:12px">FraudShield Security Team</p>
      </div>`,
  });
};
