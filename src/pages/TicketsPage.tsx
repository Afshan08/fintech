import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { LifeBuoy, Send, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const TicketsPage: React.FC = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [category, setCategory] = useState(
    user?.role === "analyst" ? "system_bug" : "fraud_dispute"
  );
  const [priority, setPriority] = useState("medium");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const res = await api.get("/tickets/me");
      setTickets(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await api.post("/tickets", {
        category,
        priority,
        subject,
        description,
      });
      setSubject("");
      setDescription("");
      setFeedback({
        type: "success",
        text: `Complaint ticket ${res.data.ticketNumber} submitted to Admin.`,
      });
      fetchTickets();
    } catch (err: any) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to submit complaint ticket.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Support & Complaint Tickets</h1>
        <p className="text-xs text-muted-foreground">
          File a complaint or issue directly to the System Administrator and track resolution status.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Submit Ticket Form */}
        <form onSubmit={handleSubmit} className="border rounded-xl bg-card p-5 space-y-4 h-fit">
          <div className="flex items-center space-x-2 border-b pb-3">
            <LifeBuoy className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">File New Complaint</h2>
          </div>

          {feedback && (
            <div
              className={`p-2.5 text-xs rounded-md border ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
                  : "bg-destructive/10 border-destructive/20 text-destructive"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground uppercase">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="fraud_dispute">Fraud Dispute</option>
                <option value="transaction_issue">Transaction Issue</option>
                <option value="account_access">Account Access</option>
                <option value="system_bug">System / Tool Issue</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground uppercase">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Subject</label>
            <input
              type="text"
              required
              placeholder="Brief summary of your complaint"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-muted-foreground uppercase">Details</label>
            <textarea
              rows={4}
              required
              placeholder="Describe the issue, relevant transaction reference, or details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <Button type="submit" size="sm" disabled={submitting} className="w-full text-xs cursor-pointer">
            <Send className="w-3.5 h-3.5 mr-1.5" />
            {submitting ? "Submitting..." : "Submit Ticket to Admin"}
          </Button>
        </form>

        {/* My Tickets List */}
        <div className="lg:col-span-2 border rounded-xl bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-sm font-semibold text-foreground">My Submitted Tickets ({tickets.length})</h2>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">Loading your tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              You have not filed any complaint tickets yet.
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t._id} className="p-3.5 rounded-lg border bg-muted/20 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-mono font-bold text-foreground">{t.ticketNumber}</span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {t.category.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {t.priority}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center space-x-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                        t.status === "resolved" || t.status === "closed"
                          ? "bg-emerald-500/15 text-emerald-600"
                          : t.status === "in_progress"
                          ? "bg-blue-500/15 text-blue-600"
                          : "bg-amber-500/15 text-amber-600"
                      }`}
                    >
                      {t.status === "resolved" || t.status === "closed" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{t.status.replace(/_/g, " ")}</span>
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold text-foreground">{t.subject}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>
                  </div>

                  {t.adminResponse && (
                    <div className="p-2.5 rounded bg-background border text-xs space-y-0.5">
                      <div className="text-[10px] font-semibold uppercase text-primary">Admin Response</div>
                      <p className="text-foreground">{t.adminResponse}</p>
                    </div>
                  )}

                  <div className="text-[10px] text-muted-foreground">
                    Submitted {new Date(t.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
