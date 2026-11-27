import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Shield, Lock, Mail, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

function PasswordStrengthMeter({ password }: { password: string }) {
  const checks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Uppercase", ok: /[A-Z]/.test(password) },
    { label: "Lowercase", ok: /[a-z]/.test(password) },
    { label: "Number", ok: /\d/.test(password) },
    { label: "Special char", ok: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const colors = ["bg-destructive", "bg-destructive", "bg-amber-500", "bg-amber-400", "bg-emerald-500", "bg-emerald-500"];
  const labels = ["", "Very weak", "Weak", "Fair", "Strong", "Very strong"];

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {checks.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i < score ? colors[score] : "bg-muted"}`} />
        ))}
      </div>
      <div className="flex justify-between">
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

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const passwordOk =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordOk) {
      setError("Password does not meet strength requirements.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const user = await register(fullName, email, password, role);
      if (user.role === "customer") navigate("/customer");
      else if (user.role === "analyst") navigate("/analyst");
      else if (user.role === "admin") navigate("/admin");
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Failed to register account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-sm bg-card border rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-foreground mb-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold tracking-tight">FraudShield</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Create Account</h1>
          <p className="text-xs text-muted-foreground">Digital Wallet & Fraud Operations</p>
        </div>

        {error && (
          <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Full Name</label>
            <div className="relative">
              <User className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Email</label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Password</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <input type={showPassword ? "text" : "password"} required value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, special"
                className="w-full pl-8 pr-8 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring" />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer">
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {password && <PasswordStrengthMeter password={password} />}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring">
              <option value="customer">Customer</option>
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <Button type="submit" size="sm" className="w-full text-xs font-medium" disabled={loading || !passwordOk}>
            {loading ? "Registering..." : "Create Account"}
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </form>

        <div className="text-center text-xs text-muted-foreground pt-1">
          Already registered?{" "}
          <Link to="/login" className="text-foreground font-medium underline underline-offset-2">Sign In</Link>
        </div>
      </div>
    </div>
  );
};
