import { CheckCircle2, Clock, Ticket } from 'lucide-react';
import { formatShortDate, isRewardExpired } from '../../utils/dates';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function RewardCard({
  reward,
  stamps = 0,
  redemption = null,
  onRedeem,
  showRedeemButton = false,
}) {
  const expired = isRewardExpired(reward.expiry);
  const unlocked = stamps >= reward.stampsRequired && !expired;
  const isRedeemed = Boolean(redemption);
  const remaining = Math.max(0, reward.stampsRequired - stamps);

  const isAmber = reward.color === 'amber';
  const badgeBoxStyle = expired
    ? 'border-line bg-surface text-muted'
    : isAmber
    ? 'border-accent/50 bg-accent/15 text-accent'
    : 'border-brand/50 bg-brand-light text-brand-fg';

  return (
    <div
      className={`rounded-2xl border bg-card p-3.5 shadow-sm transition-all ${
        expired
          ? 'border-line bg-surface/60 opacity-65 grayscale'
          : unlocked && !isRedeemed
          ? 'border-accent/60 ring-1 ring-accent/25'
          : 'border-line'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 px-1 text-center ${badgeBoxStyle}`}
        >
          <span className="font-display text-xs font-extrabold leading-tight">
            {reward.label}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-xs font-bold leading-snug text-ink sm:text-sm">
              {reward.title}
            </h3>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink/85">
                {reward.stampsRequired} STAMPS
              </span>

              {expired ? (
                <Badge tone="muted">Expired</Badge>
              ) : isRedeemed ? (
                <Badge tone="success">
                  <CheckCircle2 className="h-3 w-3" />
                  {redemption.verified ? 'Used' : `Code: ${redemption.code}`}
                </Badge>
              ) : unlocked ? (
                <span className="text-[11px] font-semibold text-success">
                  Unlocked! Ready to redeem
                </span>
              ) : (
                <span className="text-[11px] font-medium text-muted">
                  Collect {remaining} more
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted whitespace-nowrap">
              <Clock className="h-3 w-3" />
              Valid till {formatShortDate(reward.expiry)}
            </span>
          </div>
        </div>
      </div>

      {(showRedeemButton || unlocked || isRedeemed) && !expired && (unlocked || isRedeemed) && (
        <div className="mt-3 flex justify-end border-t border-line pt-2.5">
          <Button
            size="sm"
            variant={isRedeemed ? 'outline' : 'primary'}
            onClick={() => onRedeem?.(reward, redemption)}
            className="min-h-[38px] text-xs"
          >
            <Ticket className="h-3.5 w-3.5" />
            {isRedeemed ? 'Show Redeem Code' : 'Redeem Now'}
          </Button>
        </div>
      )}
    </div>
  );
}
