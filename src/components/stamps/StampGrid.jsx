import { isRewardExpired } from '../../utils/dates';
import { StampSlot } from './StampSlot';

export function StampGrid({
  totalSlots = 15,
  stamps = 0,
  rewards = [],
  redemptions = [],
  customerId,
  cardCycle = 1,
  newSlots = [],
  onMilestoneClick,
}) {
  const rewardBySlot = new Map();
  rewards.forEach((r) => {
    rewardBySlot.set(r.stampsRequired, r);
  });

  const slots = Array.from({ length: totalSlots }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-4 gap-2.5">
      {slots.map((slotNum) => {
        const milestoneReward = rewardBySlot.get(slotNum) || null;
        const isCollected = slotNum <= stamps;
        const isRedeemed = milestoneReward
          ? redemptions.some(
              (red) =>
                red.customerId === customerId &&
                red.rewardId === milestoneReward.id &&
                (red.cardCycle || 1) === cardCycle
            )
          : false;
        const isExpired = milestoneReward
          ? isRewardExpired(milestoneReward.expiry)
          : false;

        return (
          <StampSlot
            key={slotNum}
            number={slotNum}
            isCollected={isCollected}
            milestoneReward={milestoneReward}
            isRedeemed={isRedeemed}
            isExpired={isExpired}
            isNew={newSlots.includes(slotNum)}
            onMilestoneClick={onMilestoneClick}
          />
        );
      })}
    </div>
  );
}
