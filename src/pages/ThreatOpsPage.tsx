import React, { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Network,
  Zap,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThreatSimulatorBar } from "@/components/analyst/ThreatSimulatorBar";
import { FraudNetworkGraph } from "@/components/analyst/FraudNetworkGraph";

type GraphTab = "simulator" | "network";

export const ThreatOpsPage: React.FC = () => {
  const [tab, setTab] = useState<GraphTab>("simulator");
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/analyst">
            <Button variant="outline" size="sm" className="h-8 text-xs cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to Console
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">Threat Operations</h1>
            <p className="text-xs text-muted-foreground">
              Run brute-force attack simulations and explore the live fraud network graph.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs cursor-pointer" onClick={triggerRefresh}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Refresh Data
        </Button>
      </div>

      {/* Tab switcher */}
      <div className="flex items-center space-x-1 border rounded-lg p-1 bg-card w-fit">
        <button
          type="button"
          onClick={() => setTab("simulator")}
          className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            tab === "simulator" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Attack Simulator</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("network")}
          className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer ${
            tab === "network" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>Network Graph</span>
        </button>
      </div>

      {tab === "simulator" ? (
        <ThreatSimulatorBar onSimulationComplete={triggerRefresh} />
      ) : (
        <FraudNetworkGraph key={refreshKey} />
      )}
    </div>
  );
};
