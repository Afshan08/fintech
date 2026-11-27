import React, { useState, useEffect } from "react";
import { CreditCard, RotateCw, Snowflake, ShieldCheck, Check } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import type { User, Wallet } from "@/context/AuthContext";

interface VirtualCardWidgetProps {
  wallet: Wallet | null;
  user: User | null;
  onRefresh: () => Promise<void> | void;
}

export const VirtualCardWidget: React.FC<VirtualCardWidgetProps> = ({
  wallet,
  user,
  onRefresh,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [dailyLimit, setDailyLimit] = useState<number>(wallet?.dailyLimit ?? 5000);
  const [savingFreeze, setSavingFreeze] = useState(false);
  const [savingLimit, setSavingLimit] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (typeof wallet?.dailyLimit === "number") {
      setDailyLimit(wallet.dailyLimit);
    }
  }, [wallet?.dailyLimit]);

  const showFeedback = (type: "success" | "error", text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 2500);
  };

  const handleToggleFreeze = async () => {
    if (!wallet || savingFreeze) return;
    setSavingFreeze(true);
    try {
      const nextFrozen = !wallet.cardFrozen;
      await api.patch("/wallets/card-controls", { cardFrozen: nextFrozen });
      await onRefresh();
      showFeedback("success", nextFrozen ? "Virtual card frozen." : "Virtual card unfrozen.");
    } catch (err: any) {
      showFeedback("error", err.response?.data?.message || "Failed to update card status.");
    } finally {
      setSavingFreeze(false);
    }
  };

  const handleSaveLimit = async () => {
    if (!wallet || savingLimit) return;
    setSavingLimit(true);
    try {
      await api.patch("/wallets/card-controls", { dailyLimit });
      await onRefresh();
      showFeedback("success", `Daily limit set to $${dailyLimit.toLocaleString()}.`);
    } catch (err: any) {
      showFeedback("error", err.response?.data?.message || "Failed to update daily limit.");
    } finally {
      setSavingLimit(false);
    }
  };

  const last4 = wallet?.cardLast4 || "4821";
  const isCardFrozen = Boolean(wallet?.cardFrozen);
  const simulatedCvv = wallet?.accountNumber
    ? String(
        (wallet.accountNumber
          .split("")
          .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
          899) +
          100
      )
    : "429";

  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2 text-foreground font-semibold text-xs">
          <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Virtual Debit Card</span>
        </div>
        <button
          type="button"
          onClick={() => setIsFlipped((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCw className="w-3 h-3" />
          <span>{isFlipped ? "Show Front" : "Flip Card"}</span>
        </button>
      </div>

      {/* Glassmorphic / Gradient Virtual Card */}
      <div
        onClick={() => setIsFlipped((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsFlipped((prev) => !prev);
          }
        }}
        aria-label="Toggle virtual card front and back view"
        className={`relative overflow-hidden rounded-xl p-5 text-white shadow-md border border-white/15 cursor-pointer select-none transition-all duration-200 min-h-[172px] flex flex-col justify-between ${
          isCardFrozen
            ? "bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 opacity-85"
            : "bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900"
        }`}
      >
        {/* Decorative glassmorphic highlights */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-indigo-400/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-8 w-32 h-32 rounded-full bg-cyan-400/15 blur-2xl" />

        {!isFlipped ? (
          <>
            <div className="relative flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-white/80">
                FraudShield Virtual
              </span>
              {isCardFrozen ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/90 text-white shadow-sm">
                  <Snowflake className="w-2.5 h-2.5" />
                  CARD FROZEN
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white/15 text-white/90 backdrop-blur-sm">
                  Debit
                </span>
              )}
            </div>

            <div className="relative my-3">
              <div className="font-mono text-base sm:text-lg tracking-[0.2em] font-semibold text-white">
                •••• •••• •••• {last4}
              </div>
            </div>

            <div className="relative flex items-end justify-between text-xs">
              <div>
                <div className="text-[9px] uppercase tracking-wider text-white/60">Cardholder</div>
                <div className="font-medium tracking-wide text-white truncate max-w-[160px]">
                  {user?.fullName || "Customer"}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[9px] uppercase tracking-wider text-white/60">Account</div>
                <div className="font-mono text-[11px] text-white/90">
                  {wallet?.accountNumber || "N/A"}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="relative -mx-5 -mt-1 h-8 bg-black/55 border-y border-white/10 flex items-center justify-end px-5">
              {isCardFrozen && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-300">
                  CARD FROZEN
                </span>
              )}
            </div>

            <div className="relative grid grid-cols-3 gap-3 my-2 text-xs">
              <div className="bg-white/10 backdrop-blur-sm rounded-md p-2 border border-white/10">
                <div className="text-[9px] uppercase tracking-wider text-white/60">CVV</div>
                <div className="font-mono font-semibold text-white">{simulatedCvv}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-md p-2 border border-white/10 col-span-2">
                <div className="text-[9px] uppercase tracking-wider text-white/60">Routing Number</div>
                <div className="font-mono font-semibold text-white">021000021</div>
              </div>
            </div>

            <div className="relative flex items-center justify-between text-[11px] text-white/75">
              <span>Acct: <span className="font-mono text-white">{wallet?.accountNumber || "N/A"}</span></span>
              <span>Limit: <span className="font-mono text-white">${(wallet?.dailyLimit ?? 5000).toLocaleString()}</span></span>
            </div>
          </>
        )}
      </div>

      {/* Card Controls: Freeze Toggle & Daily Limit */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs">
            <div className="font-medium text-foreground">Card Security</div>
            <div className="text-[11px] text-muted-foreground">
              {isCardFrozen ? "Card payments are temporarily paused." : "Card is active for online & POS spend."}
            </div>
          </div>
          <Button
            type="button"
            variant={isCardFrozen ? "default" : "outline"}
            size="sm"
            onClick={handleToggleFreeze}
            disabled={!wallet || savingFreeze}
            className="text-xs h-8 px-3 shrink-0 cursor-pointer"
          >
            {isCardFrozen ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
                {savingFreeze ? "Updating..." : "Unfreeze Card"}
              </>
            ) : (
              <>
                <Snowflake className="w-3.5 h-3.5 mr-1.5" />
                {savingFreeze ? "Freezing..." : "Freeze Card"}
              </>
            )}
          </Button>
        </div>

        <div className="pt-2.5 border-t space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Daily Spend Limit</span>
            <span className="font-mono font-semibold text-foreground">
              ${dailyLimit.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={100}
              max={25000}
              step={100}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              disabled={!wallet || savingLimit}
              aria-label="Daily spend limit"
              className="flex-1 accent-primary cursor-pointer"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleSaveLimit}
              disabled={!wallet || savingLimit}
              className="text-xs h-7 px-3 shrink-0 cursor-pointer"
            >
              {savingLimit ? (
                "Saving..."
              ) : (
                <>
                  <Check className="w-3 h-3 mr-1" />
                  Save
                </>
              )}
            </Button>
          </div>
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>$100</span>
            <span>$25,000</span>
          </div>
        </div>

        {feedback && (
          <div
            className={`text-[11px] px-2.5 py-1.5 rounded-md border ${
              feedback.type === "error"
                ? "bg-destructive/10 border-destructive/20 text-destructive"
                : "bg-muted/60 border-border text-foreground"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
};
