import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Shield, Lock, Mail, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === "customer") navigate("/customer");
      else if (user.role === "analyst") navigate("/analyst");
      else if (user.role === "admin") navigate("/admin");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to log in. Check credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password123!");
    setError("");
    setLoading(true);
    try {
      const user = await login(demoEmail, "Password123!");
      if (user.role === "customer") navigate("/customer");
      else if (user.role === "analyst") navigate("/analyst");
      else if (user.role === "admin") navigate("/admin");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to log in.");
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
          <h1 className="text-xl font-bold tracking-tight text-foreground">Sign In</h1>
          <p className="text-xs text-muted-foreground">Digital Wallet & Fraud Operations</p>
        </div>

        {error && (
          <div className="p-3 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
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

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Password</label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-8 pr-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <Button type="submit" size="sm" className="w-full text-xs font-medium" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </form>

        <div className="pt-4 border-t space-y-2">
          <div className="text-[11px] text-muted-foreground font-medium">Demo Quick Access:</div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickLogin("customer@fraudshield.demo")}
              className="px-2 py-1.5 text-xs border rounded-md bg-muted/30 hover:bg-muted transition text-center font-medium"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("analyst@fraudshield.demo")}
              className="px-2 py-1.5 text-xs border rounded-md bg-muted/30 hover:bg-muted transition text-center font-medium"
            >
              Analyst
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin("admin@fraudshield.demo")}
              className="px-2 py-1.5 text-xs border rounded-md bg-muted/30 hover:bg-muted transition text-center font-medium"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground pt-1">
          Need an account?{" "}
          <Link to="/register" className="text-foreground font-medium underline underline-offset-2">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
};
