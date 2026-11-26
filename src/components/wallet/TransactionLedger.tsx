import React from "react";
import { Search, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TransactionLedgerProps {
  transactions: any[];
  currentUserId?: string;
  loading: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  onRefresh: () => void;
}

export const TransactionLedger: React.FC<TransactionLedgerProps> = ({
  transactions,
  currentUserId,
  loading,
  search,
  onSearchChange,
  onRefresh,
}) => {
  return (
    <div className="border rounded-xl bg-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Transaction History</h3>
          <p className="text-xs text-muted-foreground">Ledger of outgoing and incoming movements.</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search description..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8 pr-2.5 py-1.5 text-xs border rounded-md bg-background w-44 focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onRefresh} title="Refresh ledger">
            <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-muted-foreground">Loading transactions...</div>
      ) : transactions.length === 0 ? (
        <div className="py-10 text-center text-xs text-muted-foreground">No transactions recorded yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5 px-3 font-medium">Date</th>
                <th className="py-2.5 px-3 font-medium">Counterparty</th>
                <th className="py-2.5 px-3 font-medium">Reference</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {transactions.map((tx) => {
                const isSender = tx.senderUserId?._id === currentUserId || tx.senderUserId === currentUserId;
                return (
                  <tr key={tx._id} className="hover:bg-muted/30 transition">
                    <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3 font-medium">
                      {isSender ? (
                        <span>To: {tx.receiverUserId?.email || "Account"}</span>
                      ) : (
                        <span>From: {tx.senderUserId?.email || "Account"}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">{tx.reference || "Transfer"}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          tx.status === "completed"
                            ? "bg-muted text-foreground"
                            : tx.status === "flagged"
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {tx.status === "flagged" && <AlertTriangle className="w-3 h-3 mr-1" />}
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-foreground">
                      {isSender ? `-$${tx.amount.toLocaleString()}` : `+$${tx.amount.toLocaleString()}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
