import { PartyPopper, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function UnlockModal({ open, onClose, reward, onRedeemNow }) {
  if (!reward) return null;

  return (
    <Modal open={open} onClose={onClose} title="Reward Unlocked!">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-accent ring-4 ring-amber-500/20">
          <PartyPopper className="h-8 w-8 text-accent" />
        </div>

        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand-fg">
          <Sparkles className="h-3.5 w-3.5" />
          {reward.stampsRequired} Stamps Reached!
        </div>

        <h3 className="mt-3 font-display text-xl font-extrabold text-ink">
          {reward.label}
        </h3>
        <p className="mt-1 text-sm text-muted">{reward.title}</p>

        <div className="mt-5 flex flex-col gap-2">
          <Button
            onClick={() => {
              onClose?.();
              onRedeemNow?.(reward);
            }}
            className="w-full"
          >
            Redeem Reward Now
          </Button>
          <Button variant="ghost" onClick={onClose} className="w-full">
            Save for Later
          </Button>
        </div>
      </div>
    </Modal>
  );
}
