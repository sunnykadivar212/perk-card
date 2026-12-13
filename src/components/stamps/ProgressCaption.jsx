import { formatFullDate, isRewardExpired } from '../../utils/dates';
import { ordinal } from '../../utils/format';

export function ProgressCaption({ stamps = 0, rewards = [], businessName = 'Tea Post' }) {
  const nextReward = rewards
    .filter((r) => !isRewardExpired(r.expiry) && r.stampsRequired > stamps)
    .sort((a, b) => a.stampsRequired - b.stampsRequired)[0];

  if (!nextReward) {
    const anyActive = rewards.some((r) => !isRewardExpired(r.expiry));
    return (
      <p className="mt-3 text-center text-xs leading-relaxed text-muted">
        {anyActive ? (
          <>
            <strong className="font-semibold text-success">
              You&apos;ve unlocked everything!
            </strong>{' '}
            Tap a green milestone or open Rewards to claim your perks at {businessName}.
          </>
        ) : (
          <>Keep collecting stamps at {businessName} for upcoming seasonal perks.</>
        )}
      </p>
    );
  }

  const remaining = nextReward.stampsRequired - stamps;

  return (
    <p className="mt-3 text-center text-xs leading-relaxed text-ink/80">
      You&apos;re{' '}
      <strong className="font-bold text-accent">
        {remaining} {remaining === 1 ? 'stamp' : 'stamps'}
      </strong>{' '}
      away from <strong className="font-bold text-ink">Get {nextReward.label}</strong> on your{' '}
      {ordinal(nextReward.stampsRequired)} Bill (Valid till{' '}
      {formatFullDate(nextReward.expiry)})
    </p>
  );
}
