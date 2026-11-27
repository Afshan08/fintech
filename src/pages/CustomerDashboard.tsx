import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { AlertTriangle, Send, PiggyBank, ArrowRight } from "lucide-react";
import { WalletBalanceCard } from "@/components/wallet/WalletBalanceCard";
import { VirtualCardWidget } from "@/components/wallet/VirtualCardWidget";
import { PayLinkModal } from "@/components/wallet/PayLinkModal";
import { TransactionLedger } from "@/components/wallet/TransactionLedger";

export const CustomerDashboard: React.FC = () => {
  const { user, wallet, refreshUserData } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<never[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showPayLinkModal, setShowPayLinkModal] = useState(false);

  // Redirect legacy ?payTo= links directly to the dedicated Transfer page
  useEffect(() => {
    const payTo = searchParams.get("payTo");
    const amount = searchParams.get("amount");
    if (payTo) {
      const qs = new URLSearchParams({ payTo });
      if (amount) qs.set("amount", amount);
      navigate(`/customer/transfer?${qs.toString()}`, { replace: true });
    }
  }, [searchParams, navigate]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/transactions/me?search=${encodeURIComponent(search)}`);
      setTransactions(res.data.transactions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search]);

  return (
    <div className="space-y-6">
      {wallet?.isFrozen && (
        <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center space-x-3 text-destructive text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <div>
            <span className="font-semibold">Account Restricted:</span> Your wallet has been placed on hold by Risk Operations. Outgoing transfers are suspended.
          </div>
        </div>
      )}

      {/* Top Section: Wallet Balance & Virtual Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <WalletBalanceCard
          wallet={wallet}
          onOpenPayLink={() => setShowPayLinkModal(true)}
        />
        <VirtualCardWidget
          wallet={wallet}
          user={user}
          onRefresh={refreshUserData}
        />
      </div>

      {/* Quick Actions: Dedicated Transfer & Savings Vault Pages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/customer/transfer"
          className="group p-4 rounded-xl border bg-card hover:border-primary/40 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">Transfer Money</div>
              <div className="text-xs text-muted-foreground">
                Send funds via email or account number with Payee Verification
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/customer/vaults"
          className="group p-4 rounded-xl border bg-card hover:border-primary/40 transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600">
              <PiggyBank className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">Savings Vaults</div>
              <div className="text-xs text-muted-foreground">
                Ring-fence funds into goal pots & manage your savings targets
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition" />
        </Link>
      </div>

      {/* Transaction History & Ledger */}
      <TransactionLedger
        transactions={transactions}
        currentUserId={user?.id}
        loading={loading}
        search={search}
        onSearchChange={setSearch}
        onRefresh={() => {
          fetchTransactions();
          refreshUserData();
        }}
      />

      {/* Pay-Link & QR Receive Modal */}
      <PayLinkModal
        open={showPayLinkModal}
        onClose={() => setShowPayLinkModal(false)}
        wallet={wallet}
      />
    </div>
  );
};
