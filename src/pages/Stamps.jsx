import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, RotateCw, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { MenuList } from '../components/menu/MenuList';
import { RedeemModal } from '../components/rewards/RedeemModal';
import { RewardCard } from '../components/rewards/RewardCard';
import { ProgressCaption } from '../components/stamps/ProgressCaption';
import { StampGrid } from '../components/stamps/StampGrid';
import { Button } from '../components/ui/Button';
import { InstagramIcon } from '../components/ui/SocialIcons';
import { Tabs } from '../components/ui/Tabs';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Stamps({ newSlots = [], onToast }) {
  const { business, rewards, customer, redemptions, redeemReward, startNewCard } =
    useLoyalty();
  const [activeTab, setActiveTab] = useState('rewards');
  const [redeemRewardId, setRedeemRewardId] = useState(null);

  const cardCycle = customer?.cardCycle || 1;
  const isCardFull = (customer?.stamps ?? 0) >= (business.totalSlots || 15);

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

  const handleOpenRedeem = (reward, existingRedemption) => {
    const redemption = existingRedemption || redeemReward(reward.id);
    if (redemption) {
      setRedeemRewardId(reward.id);
      if (!existingRedemption) {
        onToast?.(`Generated code ${redemption.code} for ${reward.label}`);
      }
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={customer?.stamps ?? 0}
        cardCycle={cardCycle}
      />

      <div className="px-4 -mt-3.5 relative z-10">
        <Tabs
          tabs={[
            { id: 'rewards', label: 'Rewards' },
            { id: 'menu', label: 'Menu' },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
          variant="segmented"
          layoutId="stamps-screen-tab"
        />
      </div>

      <div className="flex-1 px-4 pt-4 pb-6">
        <AnimatePresence mode="wait">
          {activeTab === 'rewards' ? (
            <motion.div
              key="rewards-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              {/* Reward milestone cards */}
              <div className="space-y-2.5">
                {rewards.map((reward) => {
                  const existingRedemption =
                    redemptions.find(
                      (r) =>
                        r.customerId === customer?.id &&
                        r.rewardId === reward.id &&
                        (r.cardCycle || 1) === cardCycle
                    ) || null;
                  return (
                    <RewardCard
                      key={reward.id}
                      reward={reward}
                      stamps={customer?.stamps ?? 0}
                      redemption={existingRedemption}
                      onRedeem={handleOpenRedeem}
                    />
                  );
                })}
              </div>

              {/* Stamp card grid */}
              <section
                aria-label="Stamp card grid"
                className="rounded-3xl border border-line bg-card p-4 shadow-soft"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-ink">
                    STAMP CARD
                  </h2>
                  <span className="text-[11px] font-semibold text-accent">
                    {customer?.stamps ?? 0}/{business.totalSlots}
                  </span>
                </div>

                <StampGrid
                  totalSlots={business.totalSlots}
                  stamps={customer?.stamps ?? 0}
                  rewards={rewards}
                  redemptions={redemptions}
                  customerId={customer?.id}
                  cardCycle={cardCycle}
                  newSlots={newSlots}
                  onMilestoneClick={(reward) => {
                    const existing = redemptions.find(
                      (r) =>
                        r.customerId === customer?.id &&
                        r.rewardId === reward.id &&
                        (r.cardCycle || 1) === cardCycle
                    );
                    handleOpenRedeem(reward, existing);
                  }}
                />

                <ProgressCaption
                  stamps={customer?.stamps ?? 0}
                  rewards={rewards}
                  businessName={business.name}
                />

                {isCardFull && (
                  <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/15 p-3.5 text-center">
                    <p className="inline-flex items-center gap-1 text-xs font-bold text-amber-200">
                      <Sparkles className="h-3.5 w-3.5 text-accent" />
                      Card #{cardCycle} Complete!
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-100/80">
                      Redeem your unlocked rewards above, then start a fresh card for your next visits.
                    </p>
                    <Button
                      size="sm"
                      onClick={() => {
                        startNewCard(customer?.id);
                        onToast?.(`Started Card #${cardCycle + 1}!`);
                      }}
                      className="mt-2.5 w-full"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Start Card #{cardCycle + 1}
                    </Button>
                  </div>
                )}
              </section>

              {/* Follow & Review row */}
              <section
                aria-label="Follow and review"
                className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-sm"
              >
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                  FOLLOW &amp; REVIEW
                </p>
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={business.links.google}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-4 py-2 font-display text-xs font-bold text-[#111612] shadow-sm transition-transform hover:brightness-95 active:scale-95"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-black text-[#111612]">
                      G
                    </span>
                    <span>G Review</span>
                    <Star className="h-3.5 w-3.5 fill-[#111612] text-[#111612]" />
                  </a>

                  <a
                    href={business.links.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow on Instagram"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
                  >
                    <InstagramIcon className="h-5 w-5" />
                  </a>

                  <a
                    href={business.links.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Chat on WhatsApp"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success text-white shadow-sm transition-transform hover:scale-105 active:scale-95"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div
              key="menu-tab"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <MenuList items={business.menu} />
            </motion.div>
          )}
        </AnimatePresence>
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
