import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Shield, LogOut, ShieldAlert, Users, BarChart3, LifeBuoy, Send, PiggyBank, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Navbar: React.FC = () => {
  const { user, wallet, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="border-b bg-card/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center space-x-6">
          <Link to="/" className="flex items-center space-x-2 font-semibold text-sm tracking-tight text-foreground hover:opacity-80 transition">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-bold">FraudShield</span>
          </Link>

          <nav className="hidden md:flex items-center space-x-4 text-xs font-medium">
            {user.role === "customer" && (
              <>
                <Link to="/customer" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Overview</span>
                </Link>
                <Link to="/customer/transfer" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <Send className="w-3.5 h-3.5" />
                  <span>Transfer</span>
                </Link>
                <Link to="/customer/vaults" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <PiggyBank className="w-3.5 h-3.5" />
                  <span>Savings Vaults</span>
                </Link>
              </>
            )}
            {user.role === "analyst" && (
              <>
                <Link to="/analyst" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Analyst Console</span>
                </Link>
                <Link to="/analyst/simulator" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <Send className="w-3.5 h-3.5 rotate-45 text-amber-500" />
                  <span>Attack Simulator</span>
                </Link>
                <Link to="/analyst/live-feed" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <LifeBuoy className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Live Feed</span>
                </Link>
              </>
            )}
            {(user.role === "customer" || user.role === "analyst") && (
              <Link to="/tickets" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                <LifeBuoy className="w-3.5 h-3.5" />
                <span>Support Tickets</span>
              </Link>
            )}
            {user.role === "admin" && (
              <>
                <Link to="/admin" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <Users className="w-3.5 h-3.5" />
                  <span>Admin Center</span>
                </Link>
                <Link to="/admin/customers" className="flex items-center space-x-1.5 text-muted-foreground hover:text-foreground transition">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Customer Intelligence</span>
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center space-x-4">
          {user.role === "customer" && wallet && (
            <div className="hidden sm:flex items-baseline space-x-1.5 text-xs">
              <span className="text-muted-foreground">Balance:</span>
              <span className="font-semibold text-foreground font-mono">
                ${wallet.balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}

          <div className="flex items-center space-x-2.5 pl-3 border-l border-border">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-medium text-foreground">{user.fullName}</div>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground">
                {user.role}
              </span>
            </div>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleLogout} title="Log out">
              <LogOut className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
