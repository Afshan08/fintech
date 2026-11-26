import React from "react";
import { CheckCircle2, XCircle, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TransferResultModalProps {
  open: boolean;
  onClose: () => void;
  success: boolean;
  title: string;
  message: string;
  flagged?: boolean;
  caseNumber?: string;
}

export const TransferResultModal: React.FC<TransferResultModalProps> = ({
  open,
  onClose,
  success,
  title,
  message,
  flagged = false,
  caseNumber,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-sm p-6 text-center space-y-4 animate-in fade-in-50 zoom-in-95">
        <div className="flex justify-center">
          {success ? (
            flagged ? (
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-foreground">
                <ShieldAlert className="w-6 h-6" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-foreground">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            )
          ) : (
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-500">
              <XCircle className="w-7 h-7" />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <h3 className={`text-base font-semibold ${success ? "text-foreground" : "text-red-600 dark:text-red-500"}`}>
            {title}
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {message}
          </p>
          {caseNumber && (
            <div className="pt-2 text-[11px] font-mono text-muted-foreground">
              Case Reference: {caseNumber}
            </div>
          )}
        </div>

        <div className="pt-2">
          <Button
            type="button"
            size="sm"
            className="w-full text-xs h-9"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
