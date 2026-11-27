import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Check, X, ShieldCheck } from "lucide-react";

interface FraudRule {
  _id: string;
  key: string;
  name: string;
  description?: string;
  ruleType: "amount_threshold" | "velocity";
  thresholdValue: number;
  windowSeconds?: number;
  severity: "low" | "medium" | "high" | "critical";
  enabled: boolean;
  updatedBy?: { fullName?: string; email?: string } | null;
  updatedAt?: string;
}

const SEVERITY_STYLES: Record<FraudRule["severity"], string> = {
  critical: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  high: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  medium: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  low: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
};

export const RuleBuilderPanel: React.FC = () => {
  const [rules, setRules] = useState<FraudRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNewForm, setShowNewForm] = useState(false);

  // New rule form state
  const [newKey, setNewKey] = useState("");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newRuleType, setNewRuleType] = useState<"amount_threshold" | "velocity">("amount_threshold");
  const [newThreshold, setNewThreshold] = useState("5000");
  const [newWindowSeconds, setNewWindowSeconds] = useState("60");
  const [newSeverity, setNewSeverity] = useState<FraudRule["severity"]>("high");
  const [creating, setCreating] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editThreshold, setEditThreshold] = useState("");
  const [editWindowSeconds, setEditWindowSeconds] = useState("");
  const [editSeverity, setEditSeverity] = useState<FraudRule["severity"]>("high");
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get<{ rules: FraudRule[] }>("/admin/rules");
      setRules(res.data.rules || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to load fraud rules.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleToggleEnabled = async (rule: FraudRule) => {
    try {
      setError("");
      const res = await api.patch<{ rule: FraudRule }>(`/admin/rules/${rule._id}`, {
        enabled: !rule.enabled,
      });
      setRules((prev) => prev.map((r) => (r._id === rule._id ? res.data.rule : r)));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to update rule status.";
      setError(msg);
    }
  };

  const startEdit = (rule: FraudRule) => {
    setEditingId(rule._id);
    setEditThreshold(String(rule.thresholdValue));
    setEditWindowSeconds(String(rule.windowSeconds ?? 60));
    setEditSeverity(rule.severity);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (rule: FraudRule) => {
    const numericThreshold = Number(editThreshold);
    if (isNaN(numericThreshold) || numericThreshold < 1) {
      setError("Threshold value must be at least 1.");
      return;
    }

    const payload: {
      thresholdValue: number;
      severity: FraudRule["severity"];
      windowSeconds?: number;
    } = {
      thresholdValue: numericThreshold,
      severity: editSeverity,
    };

    if (rule.ruleType === "velocity") {
      const numericWindow = Number(editWindowSeconds);
      if (isNaN(numericWindow) || numericWindow < 1) {
        setError("Window seconds must be at least 1.");
        return;
      }
      payload.windowSeconds = numericWindow;
    }

    try {
      setSavingId(rule._id);
      setError("");
      const res = await api.patch<{ rule: FraudRule }>(`/admin/rules/${rule._id}`, payload);
      setRules((prev) => prev.map((r) => (r._id === rule._id ? res.data.rule : r)));
      setEditingId(null);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save rule changes.";
      setError(msg);
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      setError("");
      await api.delete(`/admin/rules/${ruleId}`);
      setRules((prev) => prev.filter((r) => r._id !== ruleId));
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to delete rule.";
      setError(msg);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newName.trim()) {
      setError("Rule key and name are required.");
      return;
    }
    const numericThreshold = Number(newThreshold);
    if (isNaN(numericThreshold) || numericThreshold < 1) {
      setError("Threshold value must be at least 1.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      const res = await api.post<{ rule: FraudRule }>("/admin/rules", {
        key: newKey.trim(),
        name: newName.trim(),
        description: newDescription.trim(),
        ruleType: newRuleType,
        thresholdValue: numericThreshold,
        windowSeconds: newRuleType === "velocity" ? Number(newWindowSeconds) || 60 : 60,
        severity: newSeverity,
        enabled: true,
      });
      setRules((prev) => [res.data.rule, ...prev]);
      setNewKey("");
      setNewName("");
      setNewDescription("");
      setNewThreshold("5000");
      setNewWindowSeconds("60");
      setNewSeverity("high");
      setShowNewForm(false);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to create fraud rule.";
      setError(msg);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border rounded-xl bg-card p-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Dynamic Fraud Rules Engine</h2>
            <p className="text-xs text-muted-foreground">
              Configure real-time amount thresholds and velocity windows. Changes take effect immediately.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => setShowNewForm((prev) => !prev)}
          className="h-8 text-xs cursor-pointer space-x-1.5"
        >
          {showNewForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showNewForm ? "Cancel" : "New Rule"}</span>
        </Button>
      </div>

      {error && (
        <div className="px-3 py-2 text-xs rounded-lg border border-destructive/30 bg-destructive/10 text-destructive flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="cursor-pointer hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* New Rule Form */}
      {showNewForm && (
        <form onSubmit={handleCreateRule} className="border rounded-xl bg-card p-4 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Create New Detection Rule
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Rule Key</label>
              <input
                type="text"
                required
                placeholder="e.g. RAPID_MICRO_TRANSFER"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Display Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Rapid Micro-Structuring"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Rule Type</label>
              <select
                value={newRuleType}
                onChange={(e) =>
                  setNewRuleType(e.target.value as "amount_threshold" | "velocity")
                }
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background"
              >
                <option value="amount_threshold">Amount Threshold ($)</option>
                <option value="velocity">Velocity (Tx Count / Window)</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">
                {newRuleType === "amount_threshold" ? "Threshold Amount ($)" : "Max Transfers"}
              </label>
              <input
                type="number"
                min={1}
                required
                value={newThreshold}
                onChange={(e) => setNewThreshold(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background font-mono"
              />
            </div>
            {newRuleType === "velocity" && (
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Window (Seconds)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newWindowSeconds}
                  onChange={(e) => setNewWindowSeconds(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background font-mono"
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-muted-foreground">Severity</label>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as FraudRule["severity"])}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2 lg:col-span-3">
              <label className="text-[11px] font-medium text-muted-foreground">
                Description (Optional)
              </label>
              <input
                type="text"
                placeholder="Explain what fraud pattern this rule catches..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs border rounded-md bg-background"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs cursor-pointer"
              onClick={() => setShowNewForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={creating} className="h-8 text-xs cursor-pointer">
              {creating ? "Creating..." : "Create Rule"}
            </Button>
          </div>
        </form>
      )}

      {/* Rules Table */}
      <div className="border rounded-xl bg-card p-4 overflow-x-auto">
        {loading ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Loading fraud detection rules...
          </div>
        ) : rules.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            No fraud rules configured. Create one to begin monitoring.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5 px-3 font-medium">Key / Name</th>
                <th className="py-2.5 px-3 font-medium">Type</th>
                <th className="py-2.5 px-3 font-medium">Threshold</th>
                <th className="py-2.5 px-3 font-medium">Severity</th>
                <th className="py-2.5 px-3 font-medium">State</th>
                <th className="py-2.5 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rules.map((rule) => {
                const isEditing = editingId === rule._id;
                return (
                  <tr key={rule._id} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-3">
                      <div className="flex flex-col space-y-0.5">
                        <span className="font-mono text-[11px] font-semibold text-foreground">
                          {rule.key}
                        </span>
                        <span className="text-xs font-medium text-foreground">{rule.name}</span>
                        {rule.description && (
                          <span className="text-[11px] text-muted-foreground line-clamp-1">
                            {rule.description}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-medium uppercase text-muted-foreground">
                        {rule.ruleType === "amount_threshold" ? "Amount Threshold" : "Velocity"}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex items-center space-x-1.5">
                          <input
                            type="number"
                            min={1}
                            value={editThreshold}
                            onChange={(e) => setEditThreshold(e.target.value)}
                            className="w-20 px-2 py-1 text-xs border rounded bg-background font-mono"
                          />
                          {rule.ruleType === "velocity" && (
                            <>
                              <span className="text-muted-foreground">/</span>
                              <input
                                type="number"
                                min={1}
                                value={editWindowSeconds}
                                onChange={(e) => setEditWindowSeconds(e.target.value)}
                                className="w-16 px-2 py-1 text-xs border rounded bg-background font-mono"
                              />
                              <span className="text-[10px] text-muted-foreground">s</span>
                            </>
                          )}
                        </div>
                      ) : rule.ruleType === "amount_threshold" ? (
                        <span className="font-semibold text-foreground">
                          ${rule.thresholdValue.toLocaleString()}
                        </span>
                      ) : (
                        <span className="font-semibold text-foreground">
                          {rule.thresholdValue} tx / {rule.windowSeconds ?? 60}s
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {isEditing ? (
                        <select
                          value={editSeverity}
                          onChange={(e) =>
                            setEditSeverity(e.target.value as FraudRule["severity"])
                          }
                          className="px-2 py-1 text-xs border rounded bg-background"
                        >
                          <option value="low">low</option>
                          <option value="medium">medium</option>
                          <option value="high">high</option>
                          <option value="critical">critical</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${
                            SEVERITY_STYLES[rule.severity]
                          }`}
                        >
                          {rule.severity}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(rule)}
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase transition cursor-pointer border ${
                          rule.enabled
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                            : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                        }`}
                      >
                        {rule.enabled ? "Enabled" : "Disabled"}
                      </button>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5">
                      {isEditing ? (
                        <>
                          <Button
                            size="sm"
                            variant="default"
                            disabled={savingId === rule._id}
                            onClick={() => handleSaveEdit(rule)}
                            className="h-7 px-2 text-[10px] cursor-pointer"
                          >
                            <Check className="w-3 h-3 mr-1" />
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={cancelEdit}
                            className="h-7 px-2 text-[10px] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startEdit(rule)}
                            className="h-7 px-2 text-[10px] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3 mr-1" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteRule(rule._id)}
                            className="h-7 px-2 text-[10px] cursor-pointer hover:text-destructive hover:border-destructive"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
