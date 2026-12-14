import { CheckCircle2, Copy, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { formatFullDate } from '../../utils/dates';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function RedeemModal({ open, onClose, reward, redemption }) {
  const [copied, setCopied] = useState(false);

  if (!reward || !redemption) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(redemption.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Redeem Your Reward">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          {redemption.verified ? 'Verified by cashier' : 'Show this code at the counter'}
        </div>

        <h3 className="mt-3 font-display text-base font-bold text-ink">
          {reward.title}
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Valid till {formatFullDate(reward.expiry)}
        </p>

        <div className="mt-5 rounded-2xl bg-surface p-4 border border-line">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            One-Time Verification Code
          </p>
          <div className="mt-1.5 flex items-center justify-center gap-2.5">
            <span className="font-mono text-3xl font-extrabold tracking-[0.22em] text-accent">
              {redemption.code}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy redemption code"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-card text-muted hover:text-ink border border-line"
            >
              {copied ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-muted">
          Tell the cashier this 6-character code at checkout so they can verify and mark it used.
        </p>

        <Button onClick={onClose} className="mt-4 w-full">
          Done
        </Button>
      </div>
    </Modal>
  );
}
