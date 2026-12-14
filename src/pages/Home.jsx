import { ArrowRight, Coffee, Gift, ScanLine, Sparkles, UserCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { WalletModal } from '../components/layout/WalletModal';
import { RewardCard } from '../components/rewards/RewardCard';
import { Button } from '../components/ui/Button';
import { useLoyalty } from '../hooks/useLoyalty';
import { formatTimestamp, isRewardExpired } from '../utils/dates';

export default function Home({ onNavigate }) {
  const { business, customer, rewards, redemptions, walletCards, storeSlug } =
    useLoyalty();
  const navigate = useNavigate();
  const [walletOpen, setWalletOpen] = useState(false);
  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const goTo = (routeKey, path) => {
    if (onNavigate) onNavigate(routeKey);
    else navigate(`${basePath}${path}`);
  };

  const stamps = customer?.stamps ?? 0;
  const cardCycle = customer?.cardCycle || 1;
  const totalSlots = business.totalSlots || 15;
  const progressPct = Math.min(100, Math.round((stamps / totalSlots) * 100));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  const nextReward = rewards
    .filter((r) => !isRewardExpired(r.expiry) && r.stampsRequired > stamps)
    .sort((a, b) => a.stampsRequired - b.stampsRequired)[0];

  const firstName = customer?.name?.split(' ')[0] || 'Friend';

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={stamps}
        cardCycle={cardCycle}
        subtitle={`Welcome back, ${firstName}`}
      />

      <div className="flex-1 space-y-4 px-4 py-4">
        {/* Signed-in Member Strip */}
        <div className="flex items-center justify-between rounded-2xl border border-line bg-card px-3.5 py-2.5 text-xs shadow-sm">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck className="h-4 w-4 shrink-0 text-success" />
            <span className="truncate font-medium text-ink">
              {customer?.name}
            </span>
            <span className="hidden sm:inline text-muted truncate">
              · {customer?.phone}
            </span>
          </div>
          <button
            type="button"
            onClick={() => goTo('profile', '/app/profile')}
            className="shrink-0 font-semibold text-accent hover:underline"
          >
            Switch
          </button>
        </div>

        {/* Progress Ring Card */}
        <section className="rounded-3xl border border-line bg-card p-4 shadow-soft">
          <div className="flex items-center gap-4">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="var(--brand-light)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="var(--brand)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-lg font-extrabold text-ink leading-none">
                  {stamps}/{totalSlots}
                </span>
                <span className="mt-0.5 text-[10px] font-medium text-muted">
                  Stamps
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2.5 py-0.5 text-[11px] font-semibold text-brand-fg">
                  <Sparkles className="h-3 w-3" />
                  {progressPct}% complete
                </span>
                <span className="truncate text-[11px] font-semibold text-accent">
                  {business.name}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-base font-bold text-ink">
                Hi {firstName}, ready for {business.shortName || business.name}?
              </h2>
              <p className="mt-1 text-xs text-muted">
                {nextReward
                  ? `Only ${nextReward.stampsRequired - stamps} more stamps to unlock ${nextReward.label}.`
                  : 'You have unlocked all milestone perks on this card!'}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              onClick={() => goTo('stamps', '/app/stamps')}
              className="w-full"
            >
              Stamp Card
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setWalletOpen(true)}
              className="w-full"
            >
              <Wallet className="h-3.5 w-3.5" />
              My Cards ({Math.max(1, walletCards.length)})
            </Button>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => goTo('scan', '/app/scan')}
            className="mt-2 w-full"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Scan Store QR / Enter Code
          </Button>
        </section>

        {/* Next Reward */}
        {nextReward && (
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-muted">
                Next Milestone
              </h3>
              <button
                type="button"
                onClick={() => goTo('rewards', '/app/rewards')}
                className="text-xs font-semibold text-accent hover:underline"
              >
                See all
              </button>
            </div>
            <RewardCard
              reward={nextReward}
              stamps={stamps}
              redemption={
                redemptions.find(
                  (r) =>
                    r.customerId === customer?.id &&
                    r.rewardId === nextReward.id &&
                    (r.cardCycle || 1) === cardCycle
                ) || null
              }
            />
          </section>
        )}

        {/* Recent Activity */}
        <section className="rounded-3xl border border-line bg-card p-4 shadow-sm">
          <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-muted">
            Recent Activity
          </h3>
          <div className="mt-3 space-y-2.5">
            {(customer?.history || []).slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-2xl bg-surface p-3"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    item.type === 'redeem'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-brand-light text-brand-fg'
                  }`}
                >
                  {item.type === 'redeem' ? (
                    <Gift className="h-4 w-4" />
                  ) : (
                    <Coffee className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink">{item.note}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {formatTimestamp(item.date)}
                  </p>
                </div>
                {item.count > 0 && (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">
                    +{item.count}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        walletCards={walletCards}
        currentSlug={storeSlug}
        currentBusiness={business}
        currentCustomer={customer}
      />
    </div>
  );
}
