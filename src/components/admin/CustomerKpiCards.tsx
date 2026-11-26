import React from "react";
import { Users, UserPlus, AlertTriangle, Globe } from "lucide-react";

interface CustomerKpiCardsProps {
  totalCustomers: number;
  customersToday: number;
  flaggedCustomersCount: number;
  flaggedPercentage: string | number;
  topRegion?: string;
}

export const CustomerKpiCards: React.FC<CustomerKpiCardsProps> = ({
  totalCustomers,
  customersToday,
  flaggedCustomersCount,
  flaggedPercentage,
  topRegion = "N/A",
}) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* 1. Total Customers */}
      <div className="p-4 border rounded-xl bg-card space-y-1">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[11px] font-semibold uppercase">Total Customers</span>
          <Users className="w-4 h-4 text-primary" />
        </div>
        <div className="text-2xl font-bold font-mono text-foreground">{totalCustomers}</div>
        <p className="text-[10px] text-muted-foreground">Registered wallet accounts</p>
      </div>

      {/* 2. Joined Today */}
      <div className="p-4 border rounded-xl bg-card space-y-1">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[11px] font-semibold uppercase">Joined Today</span>
          <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
          +{customersToday}
        </div>
        <p className="text-[10px] text-muted-foreground">New sign-ups today</p>
      </div>

      {/* 3. Flagged Customers */}
      <div className="p-4 border rounded-xl bg-card space-y-1">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[11px] font-semibold uppercase">Fraud Flagged</span>
          <AlertTriangle className="w-4 h-4 text-red-500" />
        </div>
        <div className="text-2xl font-bold font-mono text-red-600 dark:text-red-500">
          {flaggedCustomersCount}
        </div>
        <p className="text-[10px] text-muted-foreground">{flaggedPercentage}% of customer base</p>
      </div>

      {/* 4. Leading Region */}
      <div className="p-4 border rounded-xl bg-card space-y-1">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[11px] font-semibold uppercase">Top Geography</span>
          <Globe className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="text-base font-bold text-foreground truncate mt-1">{topRegion}</div>
        <p className="text-[10px] text-muted-foreground">Highest customer density</p>
      </div>
    </div>
  );
};
