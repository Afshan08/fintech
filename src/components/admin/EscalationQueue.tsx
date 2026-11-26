import React, { useState } from "react";
import { ShieldAlert, CheckCircle2, XCircle, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EscalationQueueProps {
  escalations: any[];
  onReviewEscalation: (id: string, decision: "approved" | "rejected", adminNotes: string) => Promise<void>;
}

const ACTION_LABELS: Record<string, string> = {
  freeze_wallet: "Freeze Wallet",
  suspend_account: "Suspend Account & Freeze Wallet",
  freeze_and_refund: "Freeze Wallet & Refund Escrow",
};

export const EscalationQueue: React.FC<EscalationQueueProps> = ({
  escalations,
  onReviewEscalation,
}) => {
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const handleDecision = async (id: string, decision: "approved" | "rejected") => {
    setSubmittingId(id);
    try {
      await onReviewEscalation(id, decision, notesById[id] || "");
    } finally {
      setSubmittingId(null);
    }
  };

  if (escalations.length === 0) {
    return (
      <div className="border rounded-xl bg-card p-8 text-center text-xs text-muted-foreground">
        No analyst escalation requests yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {escalations.map((esc) => {
        const tx = esc.transactionId;
        const analystNotes = esc.caseId?.notes || [];
        return (
          <div key={esc._id} className="border rounded-xl bg-card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-destructive" />
                  <span className="text-xs font-mono font-bold text-foreground">{esc.requestNumber}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    Case: {esc.caseId?.caseNumber || "N/A"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Target User: <span className="font-medium text-foreground">{esc.targetUserId?.fullName}</span> ({esc.targetUserId?.email}) • Requested by{" "}
                  <span className="font-medium text-foreground">{esc.requestedBy?.fullName}</span>
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-destructive/10 text-destructive">
                  {ACTION_LABELS[esc.recommendedAction] || esc.recommendedAction}
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                    esc.status === "pending"
                      ? "bg-amber-500/15 text-amber-600"
                      : esc.status === "approved"
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {esc.status}
                </span>
              </div>
            </div>

            {/* Reason & Linked Transaction */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-muted/30 border space-y-1">
                <div className="text-[10px] font-semibold uppercase text-muted-foreground">Escalation Reason</div>
                <p className="text-foreground">{esc.reason || "No reason provided"}</p>
              </div>
              {tx && (
                <div className="p-2.5 rounded-lg bg-muted/30 border space-y-1">
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground">Flagged Transaction</div>
                  <div className="font-mono font-semibold text-foreground">
                    ${Number(tx.amount).toLocaleString()} ({tx.status})
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {tx.senderUserId?.fullName || "Sender"} → {tx.receiverUserId?.fullName || "Recipient"}
                  </div>
                </div>
              )}
            </div>

            {/* Analyst Notes from Case */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase text-muted-foreground flex items-center space-x-1">
                <MessageSquare className="w-3 h-3" />
                <span>Analyst Investigation Notes ({analystNotes.length})</span>
              </div>
              {analystNotes.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">No notes recorded on this case.</p>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {analystNotes.map((n: any, idx: number) => (
                    <div key={idx} className="p-2 rounded bg-muted/40 border text-xs">
                      <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5">
                        <span className="font-medium text-foreground">{n.analystName}</span>
                        <span>{new Date(n.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-muted-foreground">{n.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Admin Action Controls */}
            {esc.status === "pending" ? (
              <div className="pt-2 border-t flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="text"
                  placeholder="Optional admin decision notes..."
                  value={notesById[esc._id] || ""}
                  onChange={(e) => setNotesById((prev) => ({ ...prev, [esc._id]: e.target.value }))}
                  className="flex-1 text-xs px-2.5 py-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={submittingId === esc._id}
                    onClick={() => handleDecision(esc._id, "approved")}
                    className="text-xs h-8 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    Approve Action
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={submittingId === esc._id}
                    onClick={() => handleDecision(esc._id, "rejected")}
                    className="text-xs h-8 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Reject
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t text-[11px] text-muted-foreground">
                Reviewed by <span className="font-medium text-foreground">{esc.reviewedBy?.fullName || "Admin"}</span>
                {esc.adminNotes ? ` — "${esc.adminNotes}"` : ""}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
