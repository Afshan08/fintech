import React from "react";
import { MessageSquare, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CaseDossierProps {
  selectedCase: any;
  status: string;
  onStatusChange: (val: string) => void;
  outcome: string;
  onOutcomeChange: (val: string) => void;
  onUpdateCase: () => void;
  noteText: string;
  onNoteChange: (val: string) => void;
  onAddNote: (e: React.FormEvent) => void;
  escalationAction: string;
  onEscalationActionChange: (val: string) => void;
  escalationReason: string;
  onEscalationReasonChange: (val: string) => void;
  onEscalateCase: (e: React.FormEvent) => void;
  escalationFeedback?: string;
}

export const CaseDossier: React.FC<CaseDossierProps> = ({
  selectedCase,
  status,
  onStatusChange,
  outcome,
  onOutcomeChange,
  onUpdateCase,
  noteText,
  onNoteChange,
  onAddNote,
  escalationAction,
  onEscalationActionChange,
  escalationReason,
  onEscalationReasonChange,
  onEscalateCase,
  escalationFeedback,
}) => {
  if (!selectedCase) {
    return (
      <div className="border rounded-xl bg-card p-6 text-center text-xs text-muted-foreground flex flex-col items-center justify-center min-h-[300px]">
        Select a case from the queue to review details and take action.
      </div>
    );
  }

  const linkedTransactions = Array.from(
    new Map(
      (selectedCase.alerts || [])
        .filter((a: any) => a.transactionId)
        .map((a: any) => [a.transactionId._id, a.transactionId])
    ).values()
  ) as any[];

  return (
    <div className="border rounded-xl bg-card p-4 space-y-4">
      <div className="border-b pb-3">
        <span className="text-[10px] font-mono uppercase text-muted-foreground">Case Dossier</span>
        <h3 className="text-sm font-bold text-foreground font-mono">{selectedCase.caseNumber}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Target: {selectedCase.targetUserId?.fullName} ({selectedCase.targetUserId?.email})
        </p>
      </div>

      {/* Linked Flagged Transactions */}
      {linkedTransactions.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase text-muted-foreground">Flagged Transactions (Escrow)</div>
          {linkedTransactions.map((tx: any) => (
            <div key={tx._id} className="p-2.5 rounded-md bg-muted/30 border text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-foreground">${Number(tx.amount).toLocaleString()}</span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600">
                  {tx.status}
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground">
                From: {tx.senderUserId?.fullName || "Sender"} → To: {tx.receiverUserId?.fullName || "Recipient"}
              </div>
              {tx.reference && <div className="text-[10px] text-muted-foreground truncate">Ref: {tx.reference}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Action form */}
      <div className="space-y-3 bg-muted/20 p-3 rounded-lg border">
        <div className="text-[11px] font-semibold uppercase text-muted-foreground">Review Decision</div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-medium text-muted-foreground">Status</label>
            <select
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="w-full text-xs p-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="open">Open</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="escalated">Escalated</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-medium text-muted-foreground">Outcome</label>
            <select
              value={outcome}
              onChange={(e) => onOutcomeChange(e.target.value)}
              className="w-full text-xs p-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="pending">Pending</option>
              <option value="cleared">Cleared (Release Escrow)</option>
              <option value="false_positive">False Positive (Release Escrow)</option>
            </select>
          </div>
        </div>
        <Button size="sm" onClick={onUpdateCase} className="w-full text-xs cursor-pointer">
          Apply Decision
        </Button>
      </div>

      {/* Escalate to Admin */}
      <form onSubmit={onEscalateCase} className="space-y-2.5 bg-destructive/5 p-3 rounded-lg border border-destructive/20">
        <div className="text-[11px] font-semibold uppercase text-destructive flex items-center space-x-1.5">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Escalate to Admin</span>
        </div>
        <select
          value={escalationAction}
          onChange={(e) => onEscalationActionChange(e.target.value)}
          className="w-full text-xs p-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <option value="freeze_wallet">Request Wallet Freeze</option>
          <option value="suspend_account">Request Account Suspension</option>
          <option value="freeze_and_refund">Request Freeze & Escrow Refund</option>
        </select>
        <textarea
          rows={2}
          required
          placeholder="Explain findings for Admin..."
          value={escalationReason}
          onChange={(e) => onEscalationReasonChange(e.target.value)}
          className="w-full text-xs p-2 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        />
        {escalationFeedback && (
          <div className="text-[11px] text-foreground bg-background/80 border rounded px-2 py-1">
            {escalationFeedback}
          </div>
        )}
        <Button
          type="submit"
          size="sm"
          variant="destructive"
          disabled={selectedCase.status === "escalated"}
          className="w-full text-xs cursor-pointer"
        >
          {selectedCase.status === "escalated" ? "Already Escalated to Admin" : "Send Escalation Ticket"}
        </Button>
      </form>

      {/* Case Notes Trail */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase text-muted-foreground flex items-center space-x-1">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Investigator Notes</span>
        </div>
        <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
          {selectedCase.notes?.map((n: any, idx: number) => (
            <div key={idx} className="p-2.5 rounded-md bg-muted/40 text-xs space-y-1 border">
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span className="font-medium text-foreground">{n.analystName}</span>
                <span>{new Date(n.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <p className="text-muted-foreground">{n.text}</p>
            </div>
          ))}
        </div>

        <form onSubmit={onAddNote} className="space-y-2 pt-1">
          <textarea
            rows={2}
            placeholder="Add analyst observation..."
            value={noteText}
            onChange={(e) => onNoteChange(e.target.value)}
            className="w-full text-xs p-2 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
          <Button type="submit" size="sm" variant="outline" className="w-full text-xs cursor-pointer">
            Append Note
          </Button>
        </form>
      </div>
    </div>
  );
};
