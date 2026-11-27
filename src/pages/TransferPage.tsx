import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { AlertTriangle, ArrowLeft, QrCode, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TransferFormCard } from "@/components/wallet/TransferFormCard";
import { PayLinkModal } from "@/components/wallet/PayLinkModal";
import { TransactionLedger } from "@/components/wallet/TransactionLedger";
import { TransferConfirmModal } from "@/components/dialogs/TransferConfirmModal";
import { TransferResultModal } from "@/components/dialogs/TransferResultModal";

export const TransferPage: React.FC = () => {
  const { user, wallet, refreshUserData } = useAuth();
  const [searchParams] = useSearchParams();
  const [transactions, setTransactions] = useState<never[]>([]);
  const [loading, setLoading] = useState(true);

  const [recipient, setRecipient] = useState(() => searchParams.get("payTo") || "");
  const [transferAmount, setTransferAmount] = useState(() => searchParams.get("amount") || "");
  const [reference, setReference] = useState("");
  const [search, setSearch] = useState("");
  const [showPayLinkModal, setShowPayLinkModal] = useState(false);

  useEffect(() => {
    const payTo = searchParams.get("payTo");
    const amount = searchParams.get("amount");
    if (payTo) setRecipient(payTo);
    if (amount) setTransferAmount(amount);
  }, [searchParams]);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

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
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search]);

  const handleInitiateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(transferAmount);
    if (!recipient || isNaN(amountNum) || amountNum <= 0) return;
    setShowConfirmModal(true);
  };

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
          message: `Your transfer of $${Number(transferAmount).toLocaleString()} was placed on escrow hold for security verification.`,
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
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setResultModal({
        open: true,
        success: false,
        flagged: false,
        title: "Transaction Failed",
        message: axiosErr.response?.data?.message || "Transfer was rejected. No funds were deducted from your wallet.",
      });
    } finally {
      setSubmittingTransfer(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/customer">
            <Button variant="outline" size="sm" className="h-8 text-xs cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to Overview
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">Transfer Money</h1>
            <p className="text-xs text-muted-foreground">
              Send funds securely with Confirmation of Payee & real-time fraud screening.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowPayLinkModal(true)} className="h-8 text-xs cursor-pointer">
          <QrCode className="w-3.5 h-3.5 mr-1.5" />
          Receive / Pay-Link
        </Button>
      </div>

      {wallet?.isFrozen && (
        <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center space-x-3 text-destructive text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Account Restricted:</strong> Your wallet is frozen. Outgoing transfers are suspended.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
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

        <div className="p-5 rounded-xl border bg-card space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Transfer Limits & Security</span>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-border/50">
              <span className="text-muted-foreground">Available Balance</span>
              <span className="font-mono font-semibold text-foreground">
                ${(wallet?.balance ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/50">
              <span className="text-muted-foreground">Virtual Card Daily Limit</span>
              <span className="font-mono font-semibold text-foreground">
                ${(wallet?.dailyLimit ?? 5000).toLocaleString("en-US")}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/50">
              <span className="text-muted-foreground">Card Status</span>
              <span className={wallet?.cardFrozen ? "text-destructive font-semibold" : "text-emerald-600 font-semibold"}>
                {wallet?.cardFrozen ? "Frozen" : "Active"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground pt-1 leading-relaxed">
              Always click <strong>Verify Payee</strong> to confirm the masked recipient name before sending funds.
            </p>
          </div>
        </div>
      </div>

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

      <TransferConfirmModal
        open={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={executeTransfer}
        recipient={recipient}
        amount={transferAmount}
        reference={reference}
        loading={submittingTransfer}
      />

      <TransferResultModal
        open={resultModal.open}
        onClose={() => setResultModal((prev) => ({ ...prev, open: false }))}
        success={resultModal.success}
        title={resultModal.title}
        message={resultModal.message}
        flagged={resultModal.flagged}
        caseNumber={resultModal.caseNumber}
      />

      <PayLinkModal
        open={showPayLinkModal}
        onClose={() => setShowPayLinkModal(false)}
        wallet={wallet}
      />
    </div>
  );
};
