import React from "react";

interface AnalystKpiStripProps {
  kpis: {
    totalAlerts?: number;
    openCases?: number;
    flaggedPercentage?: string | number;
    flaggedVolume?: number;
  } | null;
}

export const AnalystKpiStrip: React.FC<AnalystKpiStripProps> = ({ kpis }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="p-4 border rounded-xl bg-card">
        <span className="text-[11px] text-muted-foreground font-medium uppercase">Total Alerts</span>
        <div className="text-2xl font-bold mt-1 text-foreground font-mono">{kpis?.totalAlerts ?? 0}</div>
        <span className="text-[10px] text-muted-foreground">Triggered by engine</span>
      </div>
      <div className="p-4 border rounded-xl bg-card">
        <span className="text-[11px] text-muted-foreground font-medium uppercase">Active Cases</span>
        <div className="text-2xl font-bold mt-1 text-foreground font-mono">{kpis?.openCases ?? 0}</div>
        <span className="text-[10px] text-muted-foreground">Under active review</span>
      </div>
      <div className="p-4 border rounded-xl bg-card">
        <span className="text-[11px] text-muted-foreground font-medium uppercase">Flagged Rate</span>
        <div className="text-2xl font-bold mt-1 text-foreground font-mono">{kpis?.flaggedPercentage ?? "0"}%</div>
        <span className="text-[10px] text-muted-foreground">Of all system transfers</span>
      </div>
      <div className="p-4 border rounded-xl bg-card">
        <span className="text-[11px] text-muted-foreground font-medium uppercase">Flagged Volume</span>
        <div className="text-2xl font-bold mt-1 text-foreground font-mono">
          ${kpis?.flaggedVolume?.toLocaleString() ?? 0}
        </div>
        <span className="text-[10px] text-muted-foreground">Total suspicious capital</span>
      </div>
    </div>
  );
};
