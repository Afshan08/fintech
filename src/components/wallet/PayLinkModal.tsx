import React, { useState, useMemo } from "react";
import { QrCode, Copy, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Wallet } from "@/context/AuthContext";

interface PayLinkModalProps {
  open: boolean;
  onClose: () => void;
  wallet: Wallet | null;
}

const QR_SIZE = 21;

function isFinderModule(r: number, c: number): boolean | null {
  const inTopLeft = r < 8 && c < 8;
  const inTopRight = r < 8 && c >= QR_SIZE - 8;
  const inBottomLeft = r >= QR_SIZE - 8 && c < 8;

  if (!inTopLeft && !inTopRight && !inBottomLeft) return null;

  const lr = inBottomLeft ? r - (QR_SIZE - 7) : r;
  const lc = inTopRight ? c - (QR_SIZE - 7) : c;

  if (lr < 0 || lc < 0 || lr > 6 || lc > 6) return false;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
  return false;
}

function buildQrMatrix(seedStr: string): boolean[][] {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const matrix: boolean[][] = [];
  for (let r = 0; r < QR_SIZE; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < QR_SIZE; c++) {
      const finder = isFinderModule(r, c);
      if (finder !== null) {
        row.push(finder);
        continue;
      }
      // Timing patterns
      if (r === 6 || c === 6) {
        row.push((r + c) % 2 === 0);
        continue;
      }
      // Deterministic pseudo-random module based on seed + coordinates
      let cellHash = hash ^ (r * 31 + c * 17);
      cellHash = Math.imul(cellHash ^ (cellHash >>> 13), 1274126177);
      cellHash = cellHash ^ (cellHash >>> 16);
      row.push((cellHash & 1) === 1);
    }
    matrix.push(row);
  }
  return matrix;
}

export const PayLinkModal: React.FC<PayLinkModalProps> = ({ open, onClose, wallet }) => {
  const [amount, setAmount] = useState("");
  const [copied, setCopied] = useState(false);

  const accountNumber = wallet?.accountNumber || "";
  const qrMatrix = useMemo(() => buildQrMatrix(accountNumber || "FRAUDSHIELD"), [accountNumber]);

  if (!open) return null;

  const trimmedAmount = amount.trim();
  const payLink = `${window.location.origin}/customer/transfer?payTo=${encodeURIComponent(accountNumber)}${
    trimmedAmount ? `&amount=${encodeURIComponent(trimmedAmount)}` : ""
  }`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-xl shadow-xl w-full max-w-sm p-6 space-y-5 animate-in fade-in-50 zoom-in-95">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-base font-semibold text-foreground">
              <QrCode className="w-4 h-4 text-muted-foreground" />
              <h3>Receive &amp; Pay-Link</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Share your QR code or payment link to receive instant transfers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-muted-foreground hover:text-foreground p-1 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Deterministic Inline SVG QR Matrix */}
        <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-muted/40 border space-y-2.5">
          <div className="p-2.5 bg-white rounded-lg border shadow-sm">
            <svg
              viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
              className="w-36 h-36 block"
              role="img"
              aria-label={`QR code for account ${accountNumber}`}
            >
              <rect width={QR_SIZE} height={QR_SIZE} fill="#ffffff" />
              {qrMatrix.map((row, rIdx) =>
                row.map((filled, cIdx) =>
                  filled ? (
                    <rect
                      key={`${rIdx}-${cIdx}`}
                      x={cIdx}
                      y={rIdx}
                      width={1}
                      height={1}
                      fill="#0f172a"
                    />
                  ) : null
                )
              )}
            </svg>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground">
            Account: <span className="font-semibold text-foreground">{accountNumber || "N/A"}</span>
          </div>
        </div>

        {/* Optional Requested Amount */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-medium text-muted-foreground">
            Requested Amount (optional)
          </label>
          <input
            type="number"
            min="1"
            step="0.01"
            placeholder="e.g. 125.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-mono border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {/* Shareable URL Preview */}
        <div className="p-2.5 rounded-lg bg-muted/40 border text-[11px] font-mono text-foreground break-all select-all">
          {payLink}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-row items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="flex-1 w-full text-xs h-9 cursor-pointer"
          >
            Close
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleCopy}
            className="flex-1 w-full text-xs h-9 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copy Link
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
