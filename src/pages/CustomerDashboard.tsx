import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { AlertTriangle } from "lucide-react";
import { WalletBalanceCard } from "@/components/wallet/WalletBalanceCard";
import { TransferFormCard } from "@/components/wallet/TransferFormCard";
import { VirtualCardWidget } from "@/components/wallet/VirtualCardWidget";
import { SavingsVaultsCard } from "@/components/wallet/SavingsVaultsCard";
import { PayLinkModal } from "@/components/wallet/PayLinkModal";
import { TransactionLedger } from "@/components/wallet/TransactionLedger";
import { TransferConfirmModal } from "@/components/dialogs/TransferConfirmModal";
import { TransferResultModal } from "@/components/dialogs/TransferResultModal";

export const CustomerDashboard: React.FC = () => {
  const { user, wallet, refreshUserData } = useAuth();
  const [searchParams] = useSearchParams();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Transfer form state
  const [recipient, setRecipient] = useState(() => searchParams.get("payTo") || "");
  const [transferAmount, setTransferAmount] = useState(() => searchParams.get("amount") || "");
  const [reference, setReference] = useState("");
  const [search, setSearch] = useState("");
  const [showPayLinkModal, setShowPayLinkModal] = useState(false);

  // Pre-fill transfer form when ?payTo= or ?amount= URL search params change
  useEffect(() => {
    const payTo = searchParams.get("payTo");
    const amount = searchParams.get("amount");
    if (payTo) setRecipient(payTo);
    if (amount) setTransferAmount(amount);
  }, [searchParams]);

  // Confirmation Dialogue State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  // Result Dialogue State
  const [resultModal, setResultModal] = useState<{
    open: boolean;
    success: boolean;
    title: string;
    message: string;
    flagged?: boolean;
    caseNumber?: string;
  }>({
    open: false,
    success: false,
    title: "",
    message: "",
  });

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/transactions/me?search=${encodeURIComponent(search)}`);
      setTransactions(res.data.transactions);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search]);

  // Initiate confirmation dialogue
  const handleInitiateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(transferAmount);
    if (!recipient || isNaN(amountNum) || amountNum <= 0) {
      return;
    }
    setShowConfirmModal(true);
  };

  // Execute transfer after confirmation
  const executeTransfer = async () => {
    setShowConfirmModal(false);
    setSubmittingTransfer(true);
    try {
      const res = await api.post("/transfers", {
        receiverIdentifier: recipient,
        amount: Number(transferAmount),
        reference,
      });

      refreshUserData();
      fetchTransactions();

      if (res.data.isFlagged) {
        setResultModal({
          open: true,
          success: true,
          flagged: true,
          caseNumber: res.data.caseNumber,
          title: "Transfer Processed (Flagged)",
          message: `Your transfer of $${Number(transferAmount).toLocaleString()} was completed, but flagged by automated security rules for verification.`,
        });
      } else {
        setResultModal({
          open: true,
          success: true,
          flagged: false,
          title: "Transfer Complete",
          message: `Successfully transferred $${Number(transferAmount).toLocaleString()} to ${recipient}.`,
        });
      }

      setRecipient("");
      setTransferAmount("");
      setReference("");
    } catch (err: any) {
      setResultModal({
        open: true,
        success: false,
        flagged: false,
        title: "Transaction Failed",
        message: err.response?.data?.message || "Transfer was rejected. No funds were deducted from your wallet.",
      });
    } finally {
      setSubmittingTransfer(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Frozen Banner */}
      {wallet?.isFrozen && (
        <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center space-x-3 text-destructive text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <div>
            <span className="font-semibold">Account Restricted:</span> Your wallet has been placed on hold by Risk Operations. Outgoing transfers are suspended.
          </div>
        </div>
      )}

      {/* Top Section: Wallet Balance & Transfer Form Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <WalletBalanceCard
          wallet={wallet}
          onOpenPayLink={() => setShowPayLinkModal(true)}
        />
        <TransferFormCard
          recipient={recipient}
          onRecipientChange={setRecipient}
          transferAmount={transferAmount}
          onAmountChange={setTransferAmount}
          reference={reference}
          onReferenceChange={setReference}
          onSubmit={handleInitiateTransfer}
          isFrozen={wallet?.isFrozen}
          submitting={submittingTransfer}
        />
      </div>

      {/* Virtual Card & Savings Vaults */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <VirtualCardWidget
          wallet={wallet}
          user={user}
          onRefresh={refreshUserData}
        />
        <SavingsVaultsCard
          onRefreshWallet={refreshUserData}
          isFrozen={wallet?.isFrozen}
        />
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

      {/* Reusable Dialogue: Confirmation modal before transferring */}
      <TransferConfirmModal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={executeTransfer}
        recipient={recipient}
        amount={transferAmount}
        reference={reference}
        loading={submittingTransfer}
      />

      {/* Reusable Dialogue: Outcome modal (Checkmark or Red Cross mark) */}
      <TransferResultModal
        open={resultModal.open}
        onClose={() => setResultModal((prev) => ({ ...prev, open: false }))}
        success={resultModal.success}
        title={resultModal.title}
        message={resultModal.message}
        flagged={resultModal.flagged}
        caseNumber={resultModal.caseNumber}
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
