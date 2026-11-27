import React, { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Zap,
  ShieldAlert,
  GitBranch,
  Loader2,
  CheckCircle2,
  X,
  Gauge,
  Network,
  Shield,
} from "lucide-react";

type ScenarioId =
  | "structuring"
  | "high_value_drain"
  | "mule_ring"
  | "velocity_burst"
  | "coordinated_attack";

interface StepResult {
  step: number;
  label: string;
  isLegit: boolean;
  amount: number;
  status: "completed" | "flagged";
  flags: string[];
  defenseActions: string[];
  caseNumber: string | null;
}

interface SimulationResult {
  scenario: ScenarioId;
  name: string;
  summary: string;
  transactionsCreated: number;
  alertsTriggered: number;
  casesOpened: number;
  defensesFired: number;
  steps: StepResult[];
}

interface ThreatSimulatorBarProps {
  onSimulationComplete?: () => void;
}

const SCENARIOS: {
  id: ScenarioId;
  label: string;
  description: string;
  txCount: string;
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "structuring",
    label: "Structuring",
    description: "20 mixed — 8 rapid sub-threshold splits",
    txCount: "20 tx",
    color: "text-amber-500",
    icon: Zap,
  },
  {
    id: "high_value_drain",
    label: "High-Value Drain",
    description: "15 mixed — 3 critical $11k–$25k sweeps",
    txCount: "15 tx",
    color: "text-red-500",
    icon: ShieldAlert,
  },
  {
    id: "mule_ring",
    label: "Mule Ring",
    description: "25 mixed — 12 circular 6-hop ring hops",
    txCount: "25 tx",
    color: "text-orange-500",
    icon: GitBranch,
  },
  {
    id: "velocity_burst",
    label: "Velocity Burst",
    description: "30 tx — 10 machine-gun bursts, 1 attacker",
    txCount: "30 tx",
    color: "text-purple-500",
    icon: Gauge,
  },
  {
    id: "coordinated_attack",
    label: "Coordinated Attack",
    description: "35 mixed — 5 colluders draining 1 mule",
    txCount: "35 tx",
    color: "text-rose-600",
    icon: Network,
  },
];

function DefenseTag({ action }: { action: string }) {
  const labels: Record<string, string> = {
    WALLET_FROZEN: "🔒 Wallet Frozen",
    CARD_FROZEN: "❄️ Card Frozen",
    AUTO_ESCALATED: "🚨 Auto-Escalated",
    DAILY_LIMIT_REDUCED_TO_$500: "🛑 Limit → $500",
  };
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-destructive/15 text-destructive border border-destructive/20">
      {labels[action] ?? action}
    </span>
  );
}

export const ThreatSimulatorBar: React.FC<ThreatSimulatorBarProps> = ({
  onSimulationComplete,
}) => {
  const [runningScenario, setRunningScenario] = useState<ScenarioId | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [error, setError] = useState("");

  const handleRunScenario = async (scenario: ScenarioId) => {
    try {
      setRunningScenario(scenario);
      setError("");
      setResult(null);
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

  const fraudSteps = result?.steps.filter((s) => !s.isLegit) ?? [];
  const legitSteps = result?.steps.filter((s) => s.isLegit) ?? [];
  const defendedCount = result?.steps.filter((s) => s.defenseActions.length > 0).length ?? 0;

  return (
    <div className="border rounded-xl bg-card p-4 space-y-4">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Brute-Force Attack Simulator
          </h2>
        </div>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Each scenario injects a large batch of mixed legit + fraud transactions. The fraud engine auto-defends (wallet freeze, card freeze, escalation) against every detected attack.
        </p>
      </div>

      {/* Scenario Buttons */}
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
              className="h-auto px-3 py-2 text-xs cursor-pointer flex items-start space-x-2 border-border hover:border-primary/50"
            >
              {isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary mt-0.5 shrink-0" />
              ) : (
                <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${s.color}`} />
              )}
              <div className="text-left">
                <div className="font-semibold leading-none">{s.label}</div>
                <div className="text-[10px] text-muted-foreground leading-none mt-0.5">
                  {isRunning ? "Running..." : s.description}
                </div>
                <div className={`text-[9px] font-mono leading-none mt-0.5 ${s.color}`}>
                  {s.txCount}
                </div>
              </div>
            </Button>
          );
        })}
      </div>

      {/* Error */}
      {error && (
        <div className="px-3 py-2 text-xs rounded-lg border border-destructive/30 bg-destructive/10 text-destructive flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="cursor-pointer hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Result Summary */}
      {result && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-foreground">{result.name} — Complete</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">{result.summary}</div>
              </div>
            </div>
            <button onClick={() => setResult(null)} className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: "Transactions", value: result.transactionsCreated, color: "text-foreground" },
              { label: "Alerts Fired", value: result.alertsTriggered, color: "text-amber-600 dark:text-amber-400" },
              { label: "Cases Opened", value: result.casesOpened, color: "text-red-600 dark:text-red-400" },
              { label: "Defenses Fired", value: result.defensesFired, color: "text-emerald-600 dark:text-emerald-400" },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-background/60 rounded-lg p-2 text-center">
                <div className={`text-lg font-bold font-mono ${kpi.color}`}>{kpi.value}</div>
                <div className="text-[10px] text-muted-foreground leading-tight">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Breakdown bar */}
          {result.steps.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>
                  <span className="font-medium text-emerald-600">{legitSteps.length} legit</span>
                  {" · "}
                  <span className="font-medium text-red-500">{fraudSteps.length} fraud detected</span>
                  {" · "}
                  <span className="font-medium text-amber-500">{defendedCount} auto-defended</span>
                </span>
                <button
                  onClick={() => setShowSteps(!showSteps)}
                  className="underline underline-offset-2 cursor-pointer hover:text-foreground"
                >
                  {showSteps ? "Hide steps" : "Show step log"}
                </button>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden flex">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${(legitSteps.length / result.steps.length) * 100}%` }}
                />
                <div
                  className="h-full bg-red-500"
                  style={{ width: `${(fraudSteps.length / result.steps.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Step log */}
          {showSteps && (
            <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
              {result.steps.map((s) => (
                <div
                  key={s.step}
                  className={`flex flex-wrap items-center gap-1.5 px-2 py-1.5 rounded text-[10px] font-mono ${
                    s.isLegit ? "bg-emerald-500/5" : "bg-red-500/8"
                  }`}
                >
                  <span className="text-muted-foreground w-6">#{s.step}</span>
                  <span
                    className={`font-semibold uppercase ${
                      s.isLegit ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {s.label}
                  </span>
                  <span className="text-foreground">${s.amount.toLocaleString()}</span>
                  {s.flags.map((f) => (
                    <span key={f} className="px-1 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] border border-amber-500/20">
                      {f}
                    </span>
                  ))}
                  {s.defenseActions.map((d) => (
                    <DefenseTag key={d} action={d} />
                  ))}
                  {s.caseNumber && (
                    <span className="px-1 py-0.5 rounded bg-muted text-muted-foreground text-[9px]">
                      {s.caseNumber}
                    </span>
                  )}
                  {s.isLegit && (
                    <span className="ml-auto flex items-center gap-0.5 text-emerald-600">
                      <Shield className="w-2.5 h-2.5" />
                      <span>clean</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
