import { isRewardExpired } from '../../utils/dates';
import { RewardCard } from './RewardCard';

export function RewardList({
  rewards = [],
  stamps = 0,
  redemptions = [],
  customerId,
  cardCycle = 1,
  filter = 'all',
  onRedeem,
  showRedeemButton = false,
}) {
  const getCurrentCycleRedemption = (rewardId) =>
    redemptions.find(
      (red) =>
        red.customerId === customerId &&
        red.rewardId === rewardId &&
        (red.cardCycle || 1) === cardCycle
    ) || null;

  if (filter === 'redeemed') {
    const pastRedemptions = redemptions.filter((r) => r.customerId === customerId);
    if (pastRedemptions.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-line bg-card/60 px-4 py-8 text-center">
          <p className="text-sm font-medium text-ink">No redeemed rewards yet</p>
          <p className="mt-1 text-xs text-muted">
            Once you unlock and claim a milestone, your code will appear here.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {pastRedemptions.map((red) => {
          const matchedReward = rewards.find((rw) => rw.id === red.rewardId) || {
            id: red.rewardId,
            label: red.rewardLabel,
            title: red.rewardTitle,
            stampsRequired: 0,
            color: 'red',
            expiry: red.redeemedAt,
          };
          return (
            <RewardCard
              key={red.id}
              reward={matchedReward}
              stamps={stamps}
              redemption={red}
              onRedeem={onRedeem}
              showRedeemButton={showRedeemButton}
            />
          );
        })}
      </div>
    );
  }

  const filtered = rewards.filter((reward) => {
    const expired = isRewardExpired(reward.expiry);
    const redemption = getCurrentCycleRedemption(reward.id);
    if (filter === 'available') return !expired && !redemption;
    if (filter === 'expired') return expired && !redemption;
    return true;
  });

  if (filtered.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-card/60 px-4 py-8 text-center">
        <p className="text-sm font-medium text-ink">No rewards in this tab</p>
        <p className="mt-1 text-xs text-muted">
          Keep collecting stamps at the counter to unlock your next discount.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {filtered.map((reward) => (
        <RewardCard
          key={reward.id}
          reward={reward}
          stamps={stamps}
          redemption={getCurrentCycleRedemption(reward.id)}
          onRedeem={onRedeem}
          showRedeemButton={showRedeemButton}
        />
      ))}
    </div>
  );
}
