import React, { useState } from "react";
import { Send, ShieldCheck, AlertCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

interface VerifiedPayee {
  maskedName: string;
  maskedAccount: string;
}

interface TransferFormCardProps {
  recipient: string;
  onRecipientChange: (val: string) => void;
  transferAmount: string;
  onAmountChange: (val: string) => void;
  reference: string;
  onReferenceChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isFrozen?: boolean;
  submitting?: boolean;
}

export const TransferFormCard: React.FC<TransferFormCardProps> = ({
  recipient,
  onRecipientChange,
  transferAmount,
  onAmountChange,
  reference,
  onReferenceChange,
  onSubmit,
  isFrozen = false,
  submitting = false,
}) => {
  const [verifying, setVerifying] = useState(false);
  const [verifiedPayee, setVerifiedPayee] = useState<VerifiedPayee | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const looksLikeCardNumber = /^\d{13,19}$/.test(recipient.replace(/[\s-]/g, ""));

  const handleRecipientInput = (val: string) => {
    onRecipientChange(val);
    setVerifiedPayee(null);
    setVerifyError(null);
  };

  const handleVerifyPayee = async () => {
    if (!recipient.trim()) return;
    setVerifying(true);
    setVerifyError(null);
    setVerifiedPayee(null);
    try {
      const res = await api.get(`/wallets/resolve-recipient?identifier=${encodeURIComponent(recipient.trim())}`);
      if (res.data.found) {
        setVerifiedPayee({
          maskedName: res.data.maskedName,
          maskedAccount: res.data.maskedAccount,
        });
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setVerifyError(axiosErr.response?.data?.message || "Could not verify recipient");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between">
      <div>
        <div className="flex items-center space-x-2 text-foreground font-semibold text-sm mb-1">
          <Send className="w-4 h-4 text-primary" />
          <span>Send Money</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Transfer using an email address or account number. Card numbers are blocked for PCI-DSS security.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              placeholder="Recipient email or account (e.g. analyst@fraudshield.demo)"
              value={recipient}
              onChange={(e) => handleRecipientInput(e.target.value)}
              disabled={isFrozen || submitting}
              className="flex-1 px-3 py-2 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleVerifyPayee}
              disabled={!recipient.trim() || verifying || isFrozen || submitting || looksLikeCardNumber}
              className="text-xs h-8 px-2.5 cursor-pointer shrink-0"
            >
              <Search className="w-3.5 h-3.5 mr-1" />
              {verifying ? "Checking..." : "Verify Payee"}
            </Button>
          </div>

          {looksLikeCardNumber && (
            <div className="flex items-center gap-1.5 text-[11px] text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-2.5 py-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Card numbers cannot be used for P2P transfers (PCI-DSS policy). Use email or account number.</span>
            </div>
          )}

          {verifiedPayee && (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-2.5 py-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                Confirmation of Payee: <strong>{verifiedPayee.maskedName}</strong> (Acct {verifiedPayee.maskedAccount})
              </span>
            </div>
          )}

          {verifyError && !looksLikeCardNumber && (
            <div className="flex items-center gap-1.5 text-[11px] text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-2.5 py-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{verifyError}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="Amount ($)"
            value={transferAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            disabled={isFrozen || submitting}
            className="w-full px-3 py-2 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <input
            type="text"
            placeholder="Reference note (optional)"
            value={reference}
            onChange={(e) => onReferenceChange(e.target.value)}
            disabled={isFrozen || submitting}
            className="w-full px-3 py-2 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          className="w-full text-xs font-medium mt-1 cursor-pointer"
          disabled={isFrozen || submitting || looksLikeCardNumber}
        >
          Continue to Transfer
        </Button>
      </form>
    </div>
  );
};
