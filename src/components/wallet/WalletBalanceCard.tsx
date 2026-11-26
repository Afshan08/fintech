import React from "react";
import type { Wallet } from "@/context/AuthContext";

interface WalletBalanceCardProps {
  wallet: Wallet | null;
}

export const WalletBalanceCard: React.FC<WalletBalanceCardProps> = ({ wallet }) => {
  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between">
      <div className="space-y-1">
        <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Digital Wallet</span>
        <div className="text-2xl font-bold tracking-tight text-foreground font-mono">
          ${wallet?.balance.toLocaleString("en-US", { minimumFractionDigits: 2 }) || "0.00"}
        </div>
      </div>

      <div className="mt-5 pt-3.5 border-t flex justify-between items-center text-xs text-muted-foreground">
        <div>
          <div className="text-[10px] uppercase font-semibold">Account Number</div>
          <div className="font-mono font-medium text-foreground">{wallet?.accountNumber || "N/A"}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase font-semibold">Status</div>
          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
            wallet?.isFrozen ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground"
          }`}>
            {wallet?.isFrozen ? "Restricted" : "Active"}
          </span>
        </div>
      </div>
    </div>
  );
};
