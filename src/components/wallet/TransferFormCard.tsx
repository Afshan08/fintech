import React from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between">
      <div>
        <div className="flex items-center space-x-2 text-foreground font-semibold text-xs mb-1">
          <Send className="w-3.5 h-3.5 text-muted-foreground" />
          <span>Send Money</span>
        </div>
        <p className="text-xs text-muted-foreground">Transfer to another user by email or account number.</p>
      </div>

      <form onSubmit={onSubmit} className="mt-4 space-y-2.5">
        <input
          type="text"
          required
          placeholder="Recipient email or account"
          value={recipient}
          onChange={(e) => onRecipientChange(e.target.value)}
          disabled={isFrozen || submitting}
          className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="1"
            required
            placeholder="Amount ($)"
            value={transferAmount}
            onChange={(e) => onAmountChange(e.target.value)}
            disabled={isFrozen || submitting}
            className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <input
            type="text"
            placeholder="Note (optional)"
            value={reference}
            onChange={(e) => onReferenceChange(e.target.value)}
            disabled={isFrozen || submitting}
            className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          className="w-full text-xs font-medium mt-1 cursor-pointer"
          disabled={isFrozen || submitting}
        >
          Continue to Transfer
        </Button>
      </form>
    </div>
  );
};
