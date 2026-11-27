import React, { useState, useEffect, useCallback } from "react";
import { PiggyBank, Plus, ArrowDownLeft, ArrowUpRight, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

export interface Vault {
  _id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  color?: string;
}

interface SavingsVaultsCardProps {
  onRefreshWallet: () => Promise<void> | void;
  isFrozen?: boolean;
}

const VAULT_COLORS = [
  { label: "Indigo", value: "#6366f1" },
  { label: "Emerald", value: "#10b981" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Rose", value: "#ec4899" },
  { label: "Sky", value: "#0ea5e9" },
];

export const SavingsVaultsCard: React.FC<SavingsVaultsCardProps> = ({
  onRefreshWallet,
  isFrozen = false,
}) => {
  const [vaults, setVaults] = useState<Vault[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create vault form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newColor, setNewColor] = useState(VAULT_COLORS[0].value);
  const [creating, setCreating] = useState(false);

  // Per-vault inline amount & busy state
  const [vaultAmounts, setVaultAmounts] = useState<Record<string, string>>({});
  const [busyVaultId, setBusyVaultId] = useState<string | null>(null);

  const fetchVaults = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/wallets/vaults");
      setVaults(Array.isArray(res.data.vaults) ? res.data.vaults : []);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || "Unable to load savings vaults.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVaults();
  }, [fetchVaults]);

  const handleCreateVault = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(newTarget);
    if (!newName.trim() || isNaN(targetNum) || targetNum <= 0) return;

    setCreating(true);
    setErrorMsg(null);
    try {
      await api.post("/wallets/vaults", {
        name: newName.trim(),
        targetAmount: targetNum,
        color: newColor,
      });
      setNewName("");
      setNewTarget("");
      setNewColor(VAULT_COLORS[0].value);
      setShowCreateForm(false);
      await fetchVaults();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || "Failed to create vault.");
    } finally {
      setCreating(false);
    }
  };

  const handleVaultAction = async (vaultId: string, action: "fund" | "withdraw") => {
    const rawAmount = vaultAmounts[vaultId] ?? "50";
    const amountNum = Number(rawAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setErrorMsg("Enter a valid positive amount.");
      return;
    }

    setBusyVaultId(vaultId);
    setErrorMsg(null);
    try {
      await api.post(`/wallets/vaults/${vaultId}/${action}`, { amount: amountNum });
      await Promise.all([fetchVaults(), Promise.resolve(onRefreshWallet())]);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || `Unable to ${action} vault.`);
    } finally {
      setBusyVaultId(null);
    }
  };

  return (
    <div className="p-5 rounded-xl border bg-card flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center space-x-2 text-foreground font-semibold text-xs">
            <PiggyBank className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Savings Vaults</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Set aside funds into dedicated goal pots.
          </p>
        </div>
        <Button
          type="button"
          variant={showCreateForm ? "ghost" : "outline"}
          size="sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
          disabled={isFrozen}
          className="text-xs h-7 px-2.5 shrink-0 cursor-pointer"
        >
          {showCreateForm ? (
            <>
              <X className="w-3 h-3 mr-1" />
              Close
            </>
          ) : (
            <>
              <Plus className="w-3 h-3 mr-1" />
              New Vault
            </>
          )}
        </Button>
      </div>

      {errorMsg && (
        <div className="text-[11px] px-2.5 py-1.5 rounded-md bg-destructive/10 border border-destructive/20 text-destructive">
          {errorMsg}
        </div>
      )}

      {/* Inline Create Vault Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateVault}
          className="p-3 rounded-lg border bg-muted/30 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="Vault name (e.g. Emergency)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={creating}
              className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <input
              type="number"
              min="1"
              step="1"
              required
              placeholder="Target ($)"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              disabled={creating}
              className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground mr-1">Color:</span>
              {VAULT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => setNewColor(c.value)}
                  className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                    newColor === c.value ? "ring-2 ring-offset-1 ring-foreground scale-110" : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={creating}
              className="text-xs h-7 px-3 cursor-pointer"
            >
              {creating ? "Creating..." : "Create Vault"}
            </Button>
          </div>
        </form>
      )}

      {/* Vaults List */}
      <div className="space-y-3 flex-1">
        {loading ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            Loading vaults...
          </div>
        ) : vaults.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
            No savings vaults yet. Click &ldquo;New Vault&rdquo; to create your first goal.
          </div>
        ) : (
          vaults.map((vault) => {
            const pct = Math.min(
              100,
              Math.round((vault.currentAmount / Math.max(1, vault.targetAmount)) * 100)
            );
            const barColor = vault.color || "#6366f1";
            const isBusy = busyVaultId === vault._id;
            const amountVal = vaultAmounts[vault._id] ?? "50";

            return (
              <div
                key={vault._id}
                className="p-3 rounded-lg border bg-background/60 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: barColor }}
                    />
                    <span className="text-xs font-semibold text-foreground truncate">
                      {vault.name}
                    </span>
                  </div>
                  <div className="text-xs font-mono shrink-0">
                    <span className="font-semibold text-foreground">
                      ${vault.currentAmount.toLocaleString("en-US", { minimumFractionDigits: 0 })}
                    </span>
                    <span className="text-muted-foreground">
                      {" "}
                      / ${vault.targetAmount.toLocaleString("en-US", { minimumFractionDigits: 0 })}
                    </span>
                    <span className="ml-1.5 text-[10px] font-sans font-semibold text-muted-foreground">
                      ({pct}%)
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>

                {/* Quick + Fund / Withdraw Controls */}
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={amountVal}
                    onChange={(e) =>
                      setVaultAmounts((prev) => ({ ...prev, [vault._id]: e.target.value }))
                    }
                    disabled={isBusy || isFrozen}
                    aria-label={`Amount for ${vault.name}`}
                    className="w-20 px-2 py-1 text-xs font-mono border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleVaultAction(vault._id, "fund")}
                    disabled={isBusy || isFrozen}
                    className="flex-1 text-[11px] h-7 px-2 cursor-pointer"
                  >
                    <ArrowUpRight className="w-3 h-3 mr-1" />
                    + Fund
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleVaultAction(vault._id, "withdraw")}
                    disabled={isBusy || isFrozen || vault.currentAmount <= 0}
                    className="flex-1 text-[11px] h-7 px-2 cursor-pointer"
                  >
                    <ArrowDownLeft className="w-3 h-3 mr-1" />
                    Withdraw
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
