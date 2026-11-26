import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ArrowLeft } from "lucide-react";
import { CustomerKpiCards } from "@/components/admin/CustomerKpiCards";
import { RegionDistributionChart } from "@/components/admin/RegionDistributionChart";
import type { RegionData } from "@/components/admin/RegionDistributionChart";
import { CustomerDataTable } from "@/components/admin/CustomerDataTable";
import type { CustomerRow } from "@/components/admin/CustomerDataTable";

export const CustomerAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<{
    totalCustomers: number;
    customersToday: number;
    flaggedCustomersCount: number;
    flaggedPercentageOfCustomers: string | number;
    regionBreakdown: RegionData[];
    recentCustomers: CustomerRow[];
  }>({
    totalCustomers: 0,
    customersToday: 0,
    flaggedCustomersCount: 0,
    flaggedPercentageOfCustomers: 0,
    regionBreakdown: [],
    recentCustomers: [],
  });

  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const res = await api.get("/admin/customers/analytics");
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(false);
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchAnalytics(true);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchAnalytics]);

  const topRegion = data.regionBreakdown.length > 0 ? data.regionBreakdown[0].region : "N/A";

  return (
    <div className="space-y-6">
      {/* Top Header with Back to Admin Dashboard */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Link
              to="/admin"
              className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              <span>Back to Admin Center</span>
            </Link>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Customer Intelligence & Demographics</h1>
          <p className="text-xs text-muted-foreground">
            Demographic breakdown, daily onboarding velocity, and customer fraud exposure metrics (auto-refreshes every 10s).
          </p>
        </div>
      </div>

      {/* 1. KPI Metric Strip (Total Customers, Joined Today, Flagged, Top Region) */}
      <CustomerKpiCards
        totalCustomers={data.totalCustomers}
        customersToday={data.customersToday}
        flaggedCustomersCount={data.flaggedCustomersCount}
        flaggedPercentage={data.flaggedPercentageOfCustomers}
        topRegion={topRegion}
      />

      {/* 2. Visual Regional Distribution Chart */}
      <RegionDistributionChart data={data.regionBreakdown} />

      {/* 3. Detailed Customer Risk Directory Table */}
      <CustomerDataTable customers={data.recentCustomers} loading={loading} />
    </div>
  );
};
