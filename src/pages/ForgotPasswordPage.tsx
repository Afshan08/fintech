import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Shield, Mail, Lock, KeyRound, ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type Step = "request" | "verify" | "done";

function PasswordStrengthMeter({ password }: { password: string }) {
  const checks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "Lowercase letter", ok: /[a-z]/.test(password) },
    { label: "Number", ok: /\d/.test(password) },
    { label: "Special character", ok: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const colors = ["bg-destructive", "bg-destructive", "bg-amber-500", "bg-amber-400", "bg-emerald-500", "bg-emerald-500"];
  const labels = ["", "Very weak", "Weak", "Fair", "Strong", "Very strong"];

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {checks.map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all ${i < score ? colors[score] : "bg-muted"}`}
          />
        ))}
      </div>
      <div className="flex justify-between items-start">
        <span className={`text-[10px] font-medium ${score >= 4 ? "text-emerald-600" : score >= 3 ? "text-amber-600" : "text-destructive"}`}>
          {score > 0 ? labels[score] : ""}
        </span>
        <div className="flex flex-wrap justify-end gap-x-2 gap-y-0.5">
          {checks.map((c) => (
            <span key={c.label} className={`text-[9px] ${c.ok ? "text-emerald-600" : "text-muted-foreground"}`}>
              {c.ok ? "✓" : "○"} {c.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setInfo(res.data.message);
      setStep("verify");
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Failed to send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", { email, otp, newPassword });
      setInfo(res.data.message);
      setStep("done");
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Failed to reset password.");
    } finally {
      setLoading(false);
    }
  };

  const passwordOk =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/.test(newPassword);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-sm bg-card border rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-foreground mb-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold tracking-tight">FraudShield</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            {step === "done" ? "Password Reset" : "Forgot Password"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {step === "request" && "Enter your registered email to receive a 6-digit OTP."}
            {step === "verify" && `A one-time code was sent to ${email}. Enter it below.`}
            {step === "done" && "Your password has been updated successfully."}
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
            {error}
          </div>
        )}
        {info && step !== "done" && (
          <div className="p-3 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
            {info}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground uppercase">Email</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@fraudshield.demo"
                  className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
            <Button type="submit" size="sm" className="w-full text-xs font-medium" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Code"}
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleReset} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground uppercase">6-Digit Code</label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring tracking-widest font-mono"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground uppercase">New Password</label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, upper, lower, number, special"
                  className="w-full pl-8 pr-8 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {newPassword && <PasswordStrengthMeter password={newPassword} />}
            </div>
            <Button
              type="submit"
              size="sm"
              className="w-full text-xs font-medium"
              disabled={loading || otp.length !== 6 || !passwordOk}
            >
              {loading ? "Resetting..." : "Reset Password"}
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
            <button
              type="button"
              onClick={() => setStep("request")}
              className="text-xs text-muted-foreground underline underline-offset-2 cursor-pointer hover:text-foreground w-full text-center"
            >
              Resend code
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-xs text-muted-foreground">{info}</p>
            <Link to="/login">
              <Button size="sm" className="w-full text-xs font-medium">
                Sign In
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </Link>
          </div>
        )}

        <div className="text-center text-xs text-muted-foreground pt-1">
          Remember your password?{" "}
          <Link to="/login" className="text-foreground font-medium underline underline-offset-2">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
