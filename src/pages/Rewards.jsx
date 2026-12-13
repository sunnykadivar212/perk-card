import { useState } from 'react';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { RedeemModal } from '../components/rewards/RedeemModal';
import { RewardList } from '../components/rewards/RewardList';
import { Tabs } from '../components/ui/Tabs';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Rewards({ onToast }) {
  const { business, rewards, customer, redemptions, redeemReward } = useLoyalty();
  const [tab, setTab] = useState('available');
  const [redeemRewardId, setRedeemRewardId] = useState(null);

  const cardCycle = customer?.cardCycle || 1;
  const activeRedeemReward = redeemRewardId
    ? rewards.find((r) => r.id === redeemRewardId) || null
    : null;
  const activeRedemption =
    activeRedeemReward && customer
      ? redemptions.find(
          (r) =>
            r.customerId === customer.id &&
            r.rewardId === activeRedeemReward.id &&
            (r.cardCycle || 1) === cardCycle
        ) || null
      : null;

  const handleRedeem = (reward, existingRedemption) => {
    const redemption = existingRedemption || redeemReward(reward.id);
    if (redemption) {
      setRedeemRewardId(reward.id);
      if (!existingRedemption) {
        onToast?.(`Code ${redemption.code} generated! Show at counter.`);
      }
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={customer?.stamps ?? 0}
        cardCycle={cardCycle}
        subtitle="Your Perks"
      />

      <div className="px-4 -mt-3.5 relative z-10">
        <Tabs
          tabs={[
            { id: 'available', label: 'Available' },
            { id: 'redeemed', label: 'Redeemed' },
            { id: 'expired', label: 'Expired' },
          ]}
          activeTab={tab}
          onChange={setTab}
          variant="segmented"
          layoutId="rewards-filter-tab"
        />
      </div>

      <div className="flex-1 px-4 pt-4 pb-6">
        <RewardList
          rewards={rewards}
          stamps={customer?.stamps ?? 0}
          redemptions={redemptions}
          customerId={customer?.id}
          cardCycle={cardCycle}
          filter={tab}
          onRedeem={handleRedeem}
          showRedeemButton
        />
      </div>

      <RedeemModal
        open={Boolean(activeRedeemReward && activeRedemption)}
        onClose={() => setRedeemRewardId(null)}
        reward={activeRedeemReward}
        redemption={activeRedemption}
      />
    </div>
  );
}
