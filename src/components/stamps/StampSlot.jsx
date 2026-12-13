import { motion } from 'framer-motion';
import { Check, Gift } from 'lucide-react';
import { StampPopAnimation } from './StampPopAnimation';

export function StampSlot({
  number,
  isCollected,
  milestoneReward,
  isRedeemed = false,
  isExpired = false,
  isNew = false,
  onMilestoneClick,
}) {
  const isMilestone = Boolean(milestoneReward);

  if (isMilestone) {
    const unlocked = isCollected && !isExpired;

    return (
      <motion.button
        type="button"
        disabled={!unlocked}
        onClick={() => unlocked && onMilestoneClick?.(milestoneReward)}
        whileTap={unlocked ? { scale: 0.94 } : undefined}
        initial={isNew ? { scale: 0.72 } : false}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
        aria-label={
          unlocked
            ? `Slot ${number}: ${milestoneReward.label} milestone unlocked${
                isRedeemed ? ', redeemed' : ', tap to redeem'
              }`
            : `Slot ${number}: ${milestoneReward.label} milestone locked`
        }
        className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border transition-all ${
          unlocked
            ? 'border-accent bg-accent text-[#111612] shadow-sm cursor-pointer hover:brightness-105 ring-2 ring-accent/35'
            : isExpired
            ? 'border-line bg-surface text-muted cursor-not-allowed'
            : 'border-accent/35 bg-accent/10 text-accent cursor-default'
        }`}
      >
        <Gift className="h-5 w-5" strokeWidth={2.2} />
        <span
          className={`mt-1 text-[11px] font-bold leading-none ${
            unlocked ? 'text-[#111612]' : isExpired ? 'text-muted' : 'text-accent'
          }`}
        >
          {number}
        </span>
        {unlocked && (
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white shadow">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        )}
      </motion.button>
    );
  }

  if (isCollected) {
    return (
      <motion.div
        initial={isNew ? { scale: 0.5, rotate: -12 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 440, damping: 20 }}
        aria-label={`Stamp ${number} collected`}
        className="relative flex aspect-square items-center justify-center rounded-2xl bg-brand text-white shadow-sm"
      >
        <StampPopAnimation animateDraw={isNew} />
        <span className="sr-only">{number}</span>
      </motion.div>
    );
  }

  return (
    <div
      aria-label={`Stamp ${number} empty`}
      className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-line bg-surface/50"
    >
      <span className="font-display text-xs font-semibold text-muted/60">
        {number}
      </span>
    </div>
  );
}
