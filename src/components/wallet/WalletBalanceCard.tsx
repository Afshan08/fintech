import React from "react";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Wallet } from "@/context/AuthContext";

interface WalletBalanceCardProps {
  wallet: Wallet | null;
  onOpenPayLink?: () => void;
}

export const WalletBalanceCard: React.FC<WalletBalanceCardProps> = ({ wallet, onOpenPayLink }) => {
  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">Digital Wallet</span>
          <div className="text-2xl font-bold tracking-tight text-foreground font-mono">
            ${wallet?.balance.toLocaleString("en-US", { minimumFractionDigits: 2 }) || "0.00"}
          </div>
        </div>

        {onOpenPayLink && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenPayLink}
            disabled={!wallet}
            className="text-xs h-8 px-2.5 shrink-0 cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5 mr-1.5" />
            Receive / Pay-Link
          </Button>
        )}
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
