import React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

export interface CustomerRow {
  _id: string;
  fullName: string;
  email: string;
  region: string;
  status: string;
  createdAt: string;
  walletBalance: number;
  isFrozen: boolean;
  hasFraudFlag: boolean;
}

interface CustomerDataTableProps {
  customers: CustomerRow[];
  loading: boolean;
}

export const CustomerDataTable: React.FC<CustomerDataTableProps> = ({ customers, loading }) => {
  if (loading) {
    return (
      <div className="border rounded-xl bg-card p-12 text-center text-xs text-muted-foreground">
        Loading customer intelligence...
      </div>
    );
  }

  return (
    <div className="border rounded-xl bg-card p-4 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-foreground">Customer Risk Directory</h3>
        <p className="text-xs text-muted-foreground">Detailed dossier showing signup dates, regions, and fraud flag status.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-2.5 px-3 font-medium">Customer</th>
              <th className="py-2.5 px-3 font-medium">Email</th>
              <th className="py-2.5 px-3 font-medium">Region</th>
              <th className="py-2.5 px-3 font-medium">Joined Date</th>
              <th className="py-2.5 px-3 font-medium">Wallet Balance</th>
              <th className="py-2.5 px-3 font-medium">Fraud Exposure</th>
              <th className="py-2.5 px-3 font-medium text-right">Account State</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {customers.map((c) => (
              <tr key={c._id} className="hover:bg-muted/30 transition">
                <td className="py-2.5 px-3 font-medium text-foreground">{c.fullName}</td>
                <td className="py-2.5 px-3 text-muted-foreground">{c.email}</td>
                <td className="py-2.5 px-3 text-muted-foreground font-medium">{c.region}</td>
                <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
                <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                  ${c.walletBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </td>
                <td className="py-2.5 px-3">
                  {c.hasFraudFlag ? (
                    <span className="inline-flex items-center text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Flagged Transaction
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-[10px] font-medium text-muted-foreground">
                      <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-500" />
                      Clean
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span
                    className={`inline-block text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                      c.isFrozen
                        ? "bg-destructive/10 text-destructive"
                        : c.status === "active"
                        ? "bg-muted text-foreground"
                        : "bg-destructive/10 text-destructive"
                    }`}
                  >
                    {c.isFrozen ? "Frozen" : c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
