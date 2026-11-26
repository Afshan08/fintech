import React from "react";
import { ChevronRight } from "lucide-react";

interface CaseAndAlertQueueProps {
  activeTab: "cases" | "alerts";
  onTabChange: (tab: "cases" | "alerts") => void;
  cases: any[];
  alerts: any[];
  selectedCaseId?: string;
  onSelectCase: (caseId: string) => void;
}

export const CaseAndAlertQueue: React.FC<CaseAndAlertQueueProps> = ({
  activeTab,
  onTabChange,
  cases,
  alerts,
  selectedCaseId,
  onSelectCase,
}) => {
  return (
    <div className="space-y-4">
      {/* Navigation Tabs */}
      <div className="flex space-x-2 border-b pb-2">
        <button
          type="button"
          onClick={() => onTabChange("cases")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "cases" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          Investigation Cases ({cases.length})
        </button>
        <button
          type="button"
          onClick={() => onTabChange("alerts")}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            activeTab === "alerts" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          Raw Alerts Queue ({alerts.length})
        </button>
      </div>

      <div className="border rounded-xl bg-card p-4 space-y-3">
        {activeTab === "cases" ? (
          cases.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">No investigation cases recorded.</div>
          ) : (
            <div className="space-y-2">
              {cases.map((c) => (
                <div
                  key={c._id}
                  onClick={() => onSelectCase(c._id)}
                  className={`p-3.5 border rounded-lg cursor-pointer transition flex items-center justify-between ${
                    selectedCaseId === c._id ? "border-primary bg-muted/30" : "hover:bg-muted/20"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-semibold text-xs text-foreground">{c.caseNumber}</span>
                      <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                        {c.priority} priority
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground">
                        {c.status}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Target User: <span className="font-medium text-foreground">{c.targetUserId?.fullName}</span> ({c.targetUserId?.email})
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <span>{c.notes?.length || 0} notes</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : alerts.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">No alerts found.</div>
        ) : (
          <div className="space-y-2">
            {alerts.map((a) => (
              <div key={a._id} className="p-3.5 border rounded-lg flex items-center justify-between bg-card">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-muted text-foreground">
                      {a.severity}
                    </span>
                    <span className="font-semibold text-xs text-foreground">{a.ruleTriggered}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{a.description}</p>
                  <div className="text-[11px] text-muted-foreground">
                    User: {a.userId?.email} | Status: <span className="font-medium text-foreground">{a.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
