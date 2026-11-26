import React, { useState } from "react";
import { Button } from "@/components/ui/button";

interface UserDirectoryTableProps {
  users: any[];
  onToggleFreeze: (userId: string, currentFreezeState: boolean) => void;
  onToggleSuspension: (userId: string, currentStatus: string) => void;
  onCreditBalance: (userId: string, amount: number) => void;
}

export const UserDirectoryTable: React.FC<UserDirectoryTableProps> = ({
  users,
  onToggleFreeze,
  onToggleSuspension,
  onCreditBalance,
}) => {
  const [creditAmountMap, setCreditAmountMap] = useState<Record<string, string>>({});

  const handleAmountChange = (userId: string, value: string) => {
    setCreditAmountMap((prev) => ({ ...prev, [userId]: value }));
  };

  const handleApplyCredit = (userId: string) => {
    const val = Number(creditAmountMap[userId]);
    if (!isNaN(val) && val > 0) {
      onCreditBalance(userId, val);
      setCreditAmountMap((prev) => ({ ...prev, [userId]: "" }));
    }
  };

  return (
    <div className="border rounded-xl bg-card p-4 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2.5 px-3 font-medium">User</th>
            <th className="py-2.5 px-3 font-medium">Email</th>
            <th className="py-2.5 px-3 font-medium">Role</th>
            <th className="py-2.5 px-3 font-medium">Status</th>
            <th className="py-2.5 px-3 font-medium">Balance</th>
            <th className="py-2.5 px-3 font-medium">Wallet State</th>
            <th className="py-2.5 px-3 font-medium">Admin Credit</th>
            <th className="py-2.5 px-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {users.map((u) => (
            <tr key={u._id} className="hover:bg-muted/30 transition">
              <td className="py-2.5 px-3 font-medium text-foreground">{u.fullName}</td>
              <td className="py-2.5 px-3 text-muted-foreground">{u.email}</td>
              <td className="py-2.5 px-3">
                <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                  {u.role}
                </span>
              </td>
              <td className="py-2.5 px-3">
                <span
                  className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                    u.status === "active" ? "bg-muted text-foreground" : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {u.status}
                </span>
              </td>
              <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                {u.wallet ? `$${u.wallet.balance.toLocaleString()}` : "-"}
              </td>
              <td className="py-2.5 px-3">
                {u.wallet ? (
                  <span
                    className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${
                      u.wallet.isFrozen ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {u.wallet.isFrozen ? "Frozen" : "Active"}
                  </span>
                ) : (
                  "-"
                )}
              </td>
              <td className="py-2.5 px-3">
                {u.wallet && (
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="number"
                      placeholder="$"
                      min="1"
                      value={creditAmountMap[u._id] || ""}
                      onChange={(e) => handleAmountChange(u._id, e.target.value)}
                      className="w-16 px-1.5 py-1 text-xs border rounded bg-background"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-[10px] cursor-pointer"
                      onClick={() => handleApplyCredit(u._id)}
                    >
                      Add
                    </Button>
                  </div>
                )}
              </td>
              <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                {u.wallet && (
                  <Button
                    size="sm"
                    variant={u.wallet.isFrozen ? "default" : "outline"}
                    className="text-[10px] h-7 px-2 cursor-pointer"
                    onClick={() => onToggleFreeze(u._id, u.wallet.isFrozen)}
                  >
                    {u.wallet.isFrozen ? "Unfreeze" : "Freeze"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className={`text-[10px] h-7 px-2 cursor-pointer ${
                    u.status === "active" ? "hover:text-destructive hover:border-destructive" : ""
                  }`}
                  onClick={() => onToggleSuspension(u._id, u.status)}
                >
                  {u.status === "active" ? "Suspend" : "Activate"}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
