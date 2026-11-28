import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { UserPlus, X, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";

interface UserDirectoryTableProps {
  users: any[];
  onToggleFreeze: (userId: string, currentFreezeState: boolean) => void;
  onToggleSuspension: (userId: string, currentStatus: string) => void;
  onCreditBalance: (userId: string, amount: number) => void;
  onUserCreated?: () => void;
}

export const UserDirectoryTable: React.FC<UserDirectoryTableProps> = ({
  users,
  onToggleFreeze,
  onToggleSuspension,
  onCreditBalance,
  onUserCreated,
}) => {
  const [creditAmountMap, setCreditAmountMap] = useState<Record<string, string>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"analyst" | "admin" | "customer">("analyst");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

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

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.post("/admin/users", { fullName, email, password, role });
      setMessage({ type: "success", text: res.data.message || "Account created successfully" });
      setFullName("");
      setEmail("");
      setPassword("");
      onUserCreated?.();
      setTimeout(() => {
        setShowAddModal(false);
        setMessage(null);
      }, 1500);
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to create staff account",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border rounded-xl bg-card p-4 overflow-x-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground">User & Access Management</h2>
          <p className="text-xs text-muted-foreground">Directory of registered customers and operational staff</p>
        </div>
        <Button
          size="sm"
          onClick={() => setShowAddModal(true)}
          className="h-8 text-xs cursor-pointer flex items-center space-x-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Provision Staff Account</span>
        </Button>
      </div>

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
                <span
                  className={`uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    u.role === "admin"
                      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                      : u.role === "analyst"
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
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

      {/* Provision Staff Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-card border rounded-xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Provision Staff Account</h3>
                <p className="text-xs text-muted-foreground">Admin-only: Create Analyst or Admin credentials</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setMessage(null);
                }}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {message && (
              <div
                className={`p-2.5 text-xs rounded-md border flex items-center space-x-2 ${
                  message.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                    : "bg-destructive/10 border-destructive/20 text-destructive"
                }`}
              >
                {message.type === "success" && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{message.text}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="analyst">Analyst (SOC / Fraud Console)</option>
                  <option value="admin">Administrator (Full System Control)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Officer Marcus Cole"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. analyst2@fraudshield.demo"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground uppercase">Initial Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs h-8 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="text-xs h-8 cursor-pointer"
                >
                  {submitting ? "Creating..." : "Create Account"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
