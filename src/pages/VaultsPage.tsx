import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, PiggyBank, Wallet as WalletIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SavingsVaultsCard } from "@/components/wallet/SavingsVaultsCard";

export const VaultsPage: React.FC = () => {
  const { wallet, refreshUserData } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/customer">
            <Button variant="outline" size="sm" className="h-8 text-xs cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to Overview
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">Savings Vaults</h1>
            <p className="text-xs text-muted-foreground">
              Set aside funds into dedicated goal pots separated from your spendable balance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-lg border bg-card text-xs">
          <WalletIcon className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">Available Balance:</span>
          <span className="font-mono font-semibold text-foreground">
            ${(wallet?.balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <div className="p-4 rounded-xl border bg-primary/5 border-primary/15 flex items-start gap-3 text-xs">
        <PiggyBank className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-muted-foreground leading-relaxed">
          Funds moved into Savings Vaults are ring-fenced from outgoing transfers and virtual card spending until you withdraw them back to your main wallet.
        </p>
      </div>

      <SavingsVaultsCard
        onRefreshWallet={refreshUserData}
        isFrozen={wallet?.isFrozen}
      />
    </div>
  );
};
