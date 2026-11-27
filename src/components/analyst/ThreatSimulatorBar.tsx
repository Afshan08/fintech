import React, { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Zap, ShieldAlert, GitBranch, Loader2, CheckCircle2, X } from "lucide-react";

type ScenarioId = "structuring" | "high_value_drain" | "mule_ring";

interface SimulationResult {
  scenario: ScenarioId;
  summary: string;
  transactionsCreated: number;
  alertsTriggered: number;
  casesOpened: number;
}

interface ThreatSimulatorBarProps {
  onSimulationComplete?: () => void;
}

const SCENARIOS: {
  id: ScenarioId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "structuring",
    label: "Structuring Attack",
    description: "4 rapid split wires",
    icon: Zap,
  },
  {
    id: "high_value_drain",
    label: "High-Value Drain",
    description: "$18.5k outbound sweep",
    icon: ShieldAlert,
  },
  {
    id: "mule_ring",
    label: "Mule Ring",
    description: "4-hop circular chain",
    icon: GitBranch,
  },
];

export const ThreatSimulatorBar: React.FC<ThreatSimulatorBarProps> = ({
  onSimulationComplete,
}) => {
  const [runningScenario, setRunningScenario] = useState<ScenarioId | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState("");

  const handleRunScenario = async (scenario: ScenarioId) => {
    try {
      setRunningScenario(scenario);
      setError("");
      const res = await api.post<SimulationResult>("/simulator/run", { scenario });
      setResult(res.data);
      onSimulationComplete?.();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Simulation failed to execute.";
      setError(msg);
    } finally {
      setRunningScenario(null);
    }
  };

  return (
    <div className="border rounded-xl bg-card p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-amber-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              1-Click Fraud Attack Simulator
            </h2>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Inject synthetic attack patterns into live customer wallets to test rules, SSE alerts, and network topology.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((s) => {
            const Icon = s.icon;
            const isRunning = runningScenario === s.id;
            return (
              <Button
                key={s.id}
                size="sm"
                variant="outline"
                disabled={runningScenario !== null}
                onClick={() => handleRunScenario(s.id)}
                className="h-9 px-3 text-xs cursor-pointer flex items-center space-x-2 border-border hover:border-primary/50"
              >
                {isRunning ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                ) : (
                  <Icon className="w-3.5 h-3.5 text-amber-500" />
                )}
                <div className="text-left">
                  <div className="font-semibold leading-none">{s.label}</div>
                  <div className="text-[10px] text-muted-foreground leading-none mt-0.5">
                    {s.description}
                  </div>
                </div>
              </Button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="px-3 py-2 text-xs rounded-lg border border-destructive/30 bg-destructive/10 text-destructive flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="cursor-pointer hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {result && (
        <div className="px-3 py-2.5 text-xs rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-medium text-foreground">{result.summary}</span>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] font-mono text-muted-foreground">
                <span>
                  Tx Created:{" "}
                  <strong className="text-foreground">{result.transactionsCreated}</strong>
                </span>
                <span>
                  Alerts Triggered:{" "}
                  <strong className="text-amber-600 dark:text-amber-400">
                    {result.alertsTriggered}
                  </strong>
                </span>
                <span>
                  Cases Opened:{" "}
                  <strong className="text-red-600 dark:text-red-400">{result.casesOpened}</strong>
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setResult(null)}
            className="text-muted-foreground hover:text-foreground cursor-pointer self-end sm:self-center"
            aria-label="Dismiss simulation result"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
