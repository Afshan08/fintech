import React, { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { Radio, Trash2 } from "lucide-react";

type ThreatEventType =
  | "connected"
  | "alert_created"
  | "case_created"
  | "rule_updated"
  | "simulator_step";

interface ThreatEventItem {
  id: string;
  type: ThreatEventType;
  timestamp: string;
  summary: string;
}

interface LiveThreatTickerProps {
  onThreatEvent?: () => void;
}

const EVENT_BADGE_STYLES: Record<ThreatEventType, string> = {
  connected: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  alert_created: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  case_created: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  rule_updated: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
  simulator_step: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
};

function formatEventSummary(type: ThreatEventType, raw: Record<string, unknown>): string {
  const payload = (raw.payload as Record<string, unknown> | undefined) || raw;

  if (type === "connected") {
    return "Subscribed to real-time FraudShield SSE threat stream.";
  }
  if (type === "simulator_step") {
    const scenario = String(payload.scenario || "sim");
    const step = payload.step ?? "?";
    const total = payload.totalSteps ?? "?";
    const amount = Number(payload.amount || 0).toLocaleString();
    const status = String(payload.status || "completed");
    return `[${scenario}] Step ${step}/${total}: $${amount} (${status})${
      payload.caseNumber ? ` • Case ${String(payload.caseNumber)}` : ""
    }`;
  }
  if (type === "alert_created") {
    const rule = String(payload.ruleTriggered || payload.rule || "FRAUD_RULE");
    const severity = String(payload.severity || "high").toUpperCase();
    const amount = payload.amount ? ` • $${Number(payload.amount).toLocaleString()}` : "";
    return `${severity} alert: ${rule}${amount}`;
  }
  if (type === "case_created") {
    const caseNum = String(payload.caseNumber || "CASE");
    const priority = String(payload.priority || "high").toUpperCase();
    return `Investigation ${caseNum} opened (${priority} priority)`;
  }
  if (type === "rule_updated") {
    const action = String(payload.action || "updated");
    const ruleObj = payload.rule as Record<string, unknown> | undefined;
    const key = String(payload.key || ruleObj?.key || "RULE");
    return `Fraud rule ${key} ${action}`;
  }
  return "Threat stream event received.";
}

export const LiveThreatTicker: React.FC<LiveThreatTickerProps> = ({ onThreatEvent }) => {
  const [status, setStatus] = useState<"connecting" | "live" | "reconnecting">("connecting");
  const [events, setEvents] = useState<ThreatEventItem[]>([]);
  const onThreatEventRef = useRef(onThreatEvent);

  useEffect(() => {
    onThreatEventRef.current = onThreatEvent;
  }, [onThreatEvent]);

  useEffect(() => {
    const token = localStorage.getItem("fraudshield_token") || "";
    if (!token) {
      setStatus("reconnecting");
      return;
    }

    const baseUrl = api.defaults.baseURL || "http://localhost:5000/api";
    const streamUrl = `${baseUrl}/stream/threats?token=${encodeURIComponent(token)}`;
    const es = new EventSource(streamUrl);

    const pushEvent = (type: ThreatEventType, dataStr: string) => {
      try {
        const parsed = JSON.parse(dataStr) as Record<string, unknown>;
        const item: ThreatEventItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type,
          timestamp: String(parsed.timestamp || new Date().toISOString()),
          summary: formatEventSummary(type, parsed),
        };
        setEvents((prev) => [item, ...prev].slice(0, 25));
      } catch {
        // Ignore malformed SSE payload
      }
    };

    const handleConnected = (e: MessageEvent) => {
      setStatus("live");
      pushEvent("connected", e.data);
    };

    const handleAlertCreated = (e: MessageEvent) => {
      pushEvent("alert_created", e.data);
      onThreatEventRef.current?.();
    };

    const handleCaseCreated = (e: MessageEvent) => {
      pushEvent("case_created", e.data);
      onThreatEventRef.current?.();
    };

    const handleRuleUpdated = (e: MessageEvent) => {
      pushEvent("rule_updated", e.data);
    };

    const handleSimulatorStep = (e: MessageEvent) => {
      pushEvent("simulator_step", e.data);
    };

    es.addEventListener("connected", handleConnected);
    es.addEventListener("alert_created", handleAlertCreated);
    es.addEventListener("case_created", handleCaseCreated);
    es.addEventListener("rule_updated", handleRuleUpdated);
    es.addEventListener("simulator_step", handleSimulatorStep);

    es.onerror = () => {
      setStatus("reconnecting");
    };

    return () => {
      es.removeEventListener("connected", handleConnected);
      es.removeEventListener("alert_created", handleAlertCreated);
      es.removeEventListener("case_created", handleCaseCreated);
      es.removeEventListener("rule_updated", handleRuleUpdated);
      es.removeEventListener("simulator_step", handleSimulatorStep);
      es.close();
    };
  }, []);

  return (
    <div className="border rounded-xl bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center space-x-2.5">
          <div
            className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
              status === "live"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                status === "live" ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-pulse"
              }`}
            />
            <span>{status === "live" ? "LIVE STREAM" : "RECONNECTING"}</span>
          </div>
          <div className="flex items-center space-x-1.5 text-xs font-semibold text-foreground">
            <Radio className="w-3.5 h-3.5 text-primary" />
            <span>Real-Time Threat Feed</span>
          </div>
        </div>

        {events.length > 0 && (
          <button
            type="button"
            onClick={() => setEvents([])}
            className="inline-flex items-center space-x-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {events.length === 0 ? (
        <div className="py-4 text-center text-xs text-muted-foreground border rounded-lg bg-muted/20">
          Waiting for incoming threat telemetry...
        </div>
      ) : (
        <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border bg-background/60 text-xs"
            >
              <div className="flex items-center space-x-2 min-w-0">
                <span
                  className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase shrink-0 ${
                    EVENT_BADGE_STYLES[ev.type]
                  }`}
                >
                  {ev.type.replace("_", " ")}
                </span>
                <span className="truncate text-foreground">{ev.summary}</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                {new Date(ev.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
