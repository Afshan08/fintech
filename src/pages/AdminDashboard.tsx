import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Users, History, BarChart3, ShieldAlert, LifeBuoy, SlidersHorizontal, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserDirectoryTable } from "@/components/admin/UserDirectoryTable";
import { AuditLogTable } from "@/components/admin/AuditLogTable";
import { EscalationQueue } from "@/components/admin/EscalationQueue";
import { ComplaintTicketsPanel } from "@/components/admin/ComplaintTicketsPanel";
import { RuleBuilderPanel } from "@/components/admin/RuleBuilderPanel";
import { FraudNetworkGraph } from "@/components/analyst/FraudNetworkGraph";

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "users" | "escalations" | "tickets" | "rules" | "network" | "audit"
  >("users");

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, logsRes, escRes, ticketsRes] = await Promise.all([
        api.get("/admin/users"),
        api.get("/admin/audit-logs"),
        api.get("/admin/escalations"),
        api.get("/tickets"),
      ]);
      setUsers(usersRes.data);
      setAuditLogs(logsRes.data.logs);
      setEscalations(escRes.data);
      setTickets(ticketsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleFreeze = async (userId: string, currentFreezeState: boolean) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { isFrozen: !currentFreezeState });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleSuspension = async (userId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "active" ? "suspended" : "active";
      await api.patch(`/admin/users/${userId}/status`, { status: newStatus });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreditBalance = async (userId: string, amount: number) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { adjustBalance: amount });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewEscalation = async (
    id: string,
    decision: "approved" | "rejected",
    adminNotes: string
  ) => {
    await api.patch(`/admin/escalations/${id}`, { decision, adminNotes });
    await fetchData();
  };

  const handleUpdateTicket = async (id: string, status: string, adminResponse: string) => {
    await api.patch(`/tickets/${id}`, { status, adminResponse });
    await fetchData();
  };

  const pendingEscalationsCount = escalations.filter((e) => e.status === "pending").length;
  const openTicketsCount = tickets.filter((t) => t.status === "open" || t.status === "in_progress").length;

  return (
    <div className="space-y-6">
      {/* Admin Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">System Administration & Audit</h1>
          <p className="text-xs text-muted-foreground">User access controls, account balance provisioning, and audit logs.</p>
        </div>
        <Link to="/admin/customers">
          <Button variant="outline" size="sm" className="text-xs h-8 cursor-pointer space-x-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-primary" />
            <span>Customer Intelligence</span>
          </Button>
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        <button
          onClick={() => setActiveTab("users")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "users" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>User Directory & Wallets ({users.length})</span>
        </button>
        <button
          onClick={() => setActiveTab("escalations")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "escalations" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>Escalations ({pendingEscalationsCount} pending)</span>
        </button>
        <button
          onClick={() => setActiveTab("tickets")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "tickets" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          <span>Complaint Tickets ({openTicketsCount} open)</span>
        </button>
        <button
          onClick={() => setActiveTab("rules")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "rules" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Fraud Rules</span>
        </button>
        <button
          onClick={() => setActiveTab("network")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "network" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>Network Graph</span>
        </button>
        <button
          onClick={() => setActiveTab("audit")}
          className={`flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "audit" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Log Trail ({auditLogs.length})</span>
        </button>
      </div>

      {activeTab === "rules" ? (
        <RuleBuilderPanel />
      ) : activeTab === "network" ? (
        <FraudNetworkGraph />
      ) : loading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Loading administrative records...</div>
      ) : activeTab === "users" ? (
        <UserDirectoryTable
          users={users}
          onToggleFreeze={handleToggleFreeze}
          onToggleSuspension={handleToggleSuspension}
          onCreditBalance={handleCreditBalance}
          onUserCreated={fetchData}
        />
      ) : activeTab === "escalations" ? (
        <EscalationQueue escalations={escalations} onReviewEscalation={handleReviewEscalation} />
      ) : activeTab === "tickets" ? (
        <ComplaintTicketsPanel tickets={tickets} onUpdateTicket={handleUpdateTicket} />
      ) : (
        <AuditLogTable logs={auditLogs} />
      )}
    </div>
  );
};
