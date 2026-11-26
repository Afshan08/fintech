import React from "react";

export interface RegionData {
  region: string;
  count: number;
  percentage: string | number;
}

interface RegionDistributionChartProps {
  data: RegionData[];
}

export const RegionDistributionChart: React.FC<RegionDistributionChartProps> = ({ data }) => {
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="border rounded-xl bg-card p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Customer Regional Distribution</h3>
        <p className="text-xs text-muted-foreground">Number and share of customers across geographic jurisdictions.</p>
      </div>

      <div className="space-y-3 pt-2">
        {data.map((item) => {
          const widthPercent = (item.count / maxCount) * 100;
          return (
            <div key={item.region} className="space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="font-medium text-foreground">{item.region}</span>
                <span className="text-muted-foreground font-mono text-[11px]">
                  {item.count} customers ({item.percentage}%)
                </span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${widthPercent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
