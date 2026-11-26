import React from "react";
import { Button } from "@/components/ui/button";

interface TransferConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  recipient: string;
  amount: number | string;
  reference?: string;
  loading?: boolean;
}

export const TransferConfirmModal: React.FC<TransferConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  recipient,
  amount,
  reference,
  loading = false,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-sm p-6 space-y-5 animate-in fade-in-50 zoom-in-95">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">Confirm Transfer</h3>
          <p className="text-xs text-muted-foreground">
            Please verify recipient and amount before confirming.
          </p>
        </div>

        <div className="p-3.5 bg-muted/40 rounded-lg space-y-2 text-xs border">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Recipient</span>
            <span className="font-medium text-foreground truncate max-w-[180px]">{recipient}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-mono font-semibold text-foreground text-sm">
              ${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
          {reference && (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Reference</span>
              <span className="text-foreground truncate max-w-[180px]">{reference}</span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground">
          Are you sure you want to proceed with this transfer?
        </p>

        {/* Action buttons: Flex container with explicit wrapping & equal widths */}
        <div className="flex flex-row items-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 text-xs h-9 cursor-pointer"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 text-xs h-9 cursor-pointer"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Sending..." : "Yes, Transfer"}
          </Button>
        </div>
      </div>
    </div>
  );
};
