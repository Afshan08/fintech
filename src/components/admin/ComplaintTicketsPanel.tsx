import React, { useState } from "react";
import { LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ComplaintTicketsPanelProps {
  tickets: any[];
  onUpdateTicket: (id: string, status: string, adminResponse: string) => Promise<void>;
}

export const ComplaintTicketsPanel: React.FC<ComplaintTicketsPanelProps> = ({
  tickets,
  onUpdateTicket,
}) => {
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "analyst">("all");
  const [draftStatus, setDraftStatus] = useState<Record<string, string>>({});
  const [draftResponse, setDraftResponse] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = tickets.filter((t) =>
    roleFilter === "all" ? true : t.creatorRole === roleFilter
  );

  const handleSave = async (ticket: any) => {
    setSavingId(ticket._id);
    try {
      await onUpdateTicket(
        ticket._id,
        draftStatus[ticket._id] ?? ticket.status,
        draftResponse[ticket._id] ?? ticket.adminResponse ?? ""
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {(["all", "customer", "analyst"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-2.5 py-1 text-xs rounded-md capitalize transition cursor-pointer ${
                roleFilter === r
                  ? "bg-primary text-primary-foreground font-medium"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {r === "all" ? `All (${tickets.length})` : `${r}s`}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border rounded-xl bg-card p-8 text-center text-xs text-muted-foreground">
          No complaint tickets found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <div key={t._id} className="border rounded-xl bg-card p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <LifeBuoy className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-mono font-bold text-foreground">{t.ticketNumber}</span>
                    <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                      {t.creatorRole}
                    </span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                      {t.category.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    From: <span className="font-medium text-foreground">{t.createdBy?.fullName}</span> ({t.createdBy?.email}) •{" "}
                    {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded self-start sm:self-auto ${
                    t.status === "resolved" || t.status === "closed"
                      ? "bg-emerald-500/15 text-emerald-600"
                      : t.status === "in_progress"
                      ? "bg-blue-500/15 text-blue-600"
                      : "bg-amber-500/15 text-amber-600"
                  }`}
                >
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-foreground">{t.subject}</h3>
                <p className="text-xs text-muted-foreground mt-1">{t.description}</p>
              </div>

              <div className="pt-2 border-t flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <select
                  value={draftStatus[t._id] ?? t.status}
                  onChange={(e) => setDraftStatus((prev) => ({ ...prev, [t._id]: e.target.value }))}
                  className="text-xs px-2.5 py-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
                <input
                  type="text"
                  placeholder="Write admin response to user..."
                  value={draftResponse[t._id] ?? t.adminResponse ?? ""}
                  onChange={(e) => setDraftResponse((prev) => ({ ...prev, [t._id]: e.target.value }))}
                  className="flex-1 text-xs px-2.5 py-1.5 border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <Button
                  size="sm"
                  disabled={savingId === t._id}
                  onClick={() => handleSave(t)}
                  className="text-xs h-8 cursor-pointer"
                >
                  {savingId === t._id ? "Saving..." : "Update Ticket"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
