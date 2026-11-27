import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { ShieldAlert, Network } from "lucide-react";
import { AnalystKpiStrip } from "@/components/analyst/AnalystKpiStrip";
import { CaseAndAlertQueue } from "@/components/analyst/CaseAndAlertQueue";
import { CaseDossier } from "@/components/analyst/CaseDossier";
import { ThreatSimulatorBar } from "@/components/analyst/ThreatSimulatorBar";
import { LiveThreatTicker } from "@/components/analyst/LiveThreatTicker";
import { FraudNetworkGraph } from "@/components/analyst/FraudNetworkGraph";

export const AnalystDashboard: React.FC = () => {
  const [cases, setCases] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>(null);
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [newNote, setNewNote] = useState("");
  const [selectedOutcome, setSelectedOutcome] = useState("pending");
  const [selectedStatus, setSelectedStatus] = useState("open");
  const [escalationAction, setEscalationAction] = useState("freeze_and_refund");
  const [escalationReason, setEscalationReason] = useState("");
  const [escalationFeedback, setEscalationFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"cases" | "alerts">("cases");
  const [viewMode, setViewMode] = useState<"queue" | "network">("queue");

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [casesRes, alertsRes, kpisRes] = await Promise.all([
        api.get("/cases"),
        api.get("/alerts"),
        api.get("/admin/analytics/kpis"),
      ]);
      setCases(casesRes.data);
      setAlerts(alertsRes.data);
      setKpis(kpisRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCaseDetails = async (caseId: string) => {
    try {
      setEscalationFeedback("");
      const res = await api.get(`/cases/${caseId}`);
      setSelectedCase(res.data);
      setSelectedStatus(res.data.status);
      setSelectedOutcome(res.data.outcome);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !selectedCase) return;
    try {
      const res = await api.post(`/cases/${selectedCase._id}/notes`, { text: newNote });
      setSelectedCase(res.data);
      setNewNote("");
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCase = async () => {
    if (!selectedCase) return;
    try {
      const res = await api.patch(`/cases/${selectedCase._id}`, {
        status: selectedStatus,
        outcome: selectedOutcome,
      });
      setSelectedCase(res.data);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEscalateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !escalationReason.trim()) return;
    try {
      setEscalationFeedback("");
      const res = await api.post(`/cases/${selectedCase._id}/escalate`, {
        recommendedAction: escalationAction,
        reason: escalationReason,
      });
      setSelectedCase(res.data.case);
      setSelectedStatus(res.data.case.status);
      setEscalationReason("");
      setEscalationFeedback(`Escalation ticket ${res.data.escalation.requestNumber} sent to Admin.`);
      fetchData();
    } catch (err: any) {
      setEscalationFeedback(err.response?.data?.message || "Failed to escalate case.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Fraud & Risk Investigation</h1>
          <p className="text-xs text-muted-foreground">Monitor rule-based flags, review dossiers, and record findings.</p>
        </div>
        <div className="flex items-center space-x-1.5 border rounded-lg p-1 bg-card self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("queue")}
            className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
              viewMode === "queue" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Cases & Alerts</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("network")}
            className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
              viewMode === "network" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Network Graph</span>
          </button>
        </div>
      </div>

      {/* Reusable KPI Strip */}
      <AnalystKpiStrip kpis={kpis} />

      {/* 1-Click Fraud Attack Simulator & Live SSE Threat Feed */}
      <ThreatSimulatorBar onSimulationComplete={fetchData} />
      <LiveThreatTicker onThreatEvent={fetchData} />

      {/* Main Content: Network Graph OR Case Queue + Dossier */}
      {viewMode === "network" ? (
        <FraudNetworkGraph />
      ) : loading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">Loading cases & alerts...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <CaseAndAlertQueue
              activeTab={activeTab}
              onTabChange={setActiveTab}
              cases={cases}
              alerts={alerts}
              selectedCaseId={selectedCase?._id}
              onSelectCase={openCaseDetails}
            />
          </div>

          <div>
            <CaseDossier
              selectedCase={selectedCase}
              status={selectedStatus}
              onStatusChange={setSelectedStatus}
              outcome={selectedOutcome}
              onOutcomeChange={setSelectedOutcome}
              onUpdateCase={handleUpdateCase}
              noteText={newNote}
              onNoteChange={setNewNote}
              onAddNote={handleAddNote}
              escalationAction={escalationAction}
              onEscalationActionChange={setEscalationAction}
              escalationReason={escalationReason}
              onEscalationReasonChange={setEscalationReason}
              onEscalateCase={handleEscalateCase}
              escalationFeedback={escalationFeedback}
            />
          </div>
        </div>
      )}
    </div>
  );
};
