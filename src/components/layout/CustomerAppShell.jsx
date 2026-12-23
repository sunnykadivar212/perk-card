import confetti from 'canvas-confetti';
import { ExternalLink, ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resolveThemeTokens } from '../../config/theme';
import { useLoyalty } from '../../hooks/useLoyalty';
import Home from '../../pages/Home';
import Profile from '../../pages/Profile';
import Rewards from '../../pages/Rewards';
import Scan from '../../pages/Scan';
import Stamps from '../../pages/Stamps';
import { RedeemModal } from '../rewards/RedeemModal';
import { UnlockModal } from '../rewards/UnlockModal';
import { Toast } from '../ui/Toast';
import { BottomNav } from './BottomNav';
import { PhoneFrame } from './PhoneFrame';

export function CustomerAppShell({ embedded = false }) {
  const { subscribeStampEvents, redeemReward, storeSlug, storeNotFound, business } =
    useLoyalty();
  const location = useLocation();
  const navigate = useNavigate();
  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const [embeddedRoute, setEmbeddedRoute] = useState('stamps');
  const [newSlots, setNewSlots] = useState([]);
  const [unlockedReward, setUnlockedReward] = useState(null);
  const [redeemTarget, setRedeemTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = window.setTimeout(
      () => setToast(null),
      type === 'error' ? 4500 : 2600
    );
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeStampEvents(({ newlyFilled, newlyUnlocked }) => {
      if (newlyFilled.length > 0) {
        setNewSlots(newlyFilled);
        window.setTimeout(() => setNewSlots([]), 1600);
      }

      if (newlyUnlocked.length > 0) {
        const reward = newlyUnlocked[0];
        setUnlockedReward(reward);

        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

        if (!prefersReduced) {
          const tokens = resolveThemeTokens(business?.theme);
          confetti({
            particleCount: 75,
            spread: 65,
            origin: { y: 0.6 },
            colors: [tokens.brand, tokens.accent, '#1F9D55', '#FFFFFF'],
          });
        }
      }
    });

    return unsubscribe;
  }, [subscribeStampEvents, business?.theme]);

  const activeRouteKey = embedded
    ? embeddedRoute
    : location.pathname
        .replace(/^\/s\/[^/]+/, '')
        .replace('/app/', '')
        .replace('/app', '') || 'stamps';

  const handleNavigate = embedded
    ? (routeKey) => setEmbeddedRoute(routeKey)
    : undefined;

  const renderScreen = () => {
    switch (activeRouteKey) {
      case 'home':
        return <Home onNavigate={handleNavigate} />;
      case 'rewards':
        return <Rewards onToast={showToast} />;
      case 'scan':
        return <Scan onNavigate={handleNavigate} onToast={showToast} />;
      case 'profile':
        return <Profile onToast={showToast} />;
      case 'stamps':
      default:
        return <Stamps newSlots={newSlots} onToast={showToast} />;
    }
  };

  const phoneContent = (
    <>
      <div className="phone-scroll flex flex-1 flex-col overflow-y-auto">
        {renderScreen()}
      </div>
      <BottomNav
        embeddedRoute={embedded ? embeddedRoute : undefined}
        onEmbeddedNavigate={handleNavigate}
        basePath={basePath}
      />
    </>
  );

  const modals = (
    <>
      <UnlockModal
        open={Boolean(unlockedReward)}
        onClose={() => setUnlockedReward(null)}
        reward={unlockedReward}
        onRedeemNow={(reward) => {
          const redemption = redeemReward(reward.id);
          if (redemption) {
            setRedeemTarget({ reward, redemption });
          } else if (embedded) {
            setEmbeddedRoute('rewards');
          } else {
            navigate(`${basePath}/app/rewards`);
          }
        }}
      />
      <RedeemModal
        open={Boolean(redeemTarget)}
        onClose={() => setRedeemTarget(null)}
        reward={redeemTarget?.reward}
        redemption={redeemTarget?.redemption}
      />
      <Toast
        toast={toast}
        bottomClass="bottom-24"
        onDismiss={() => setToast(null)}
      />
    </>
  );

  if (embedded) {
    return (
      <>
        <PhoneFrame embedded>{phoneContent}</PhoneFrame>
        {modals}
      </>
    );
  }

  if (storeNotFound) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center p-4 text-center">
        <div className="max-w-md rounded-3xl border border-line bg-card p-8 shadow-soft">
          <h1 className="font-display text-xl font-bold text-ink">
            Store not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            No loyalty program was found for &ldquo;{storeSlug}&rdquo;.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-xs font-semibold text-white"
          >
            Back to Repeatly
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Desktop helper bar above phone frame */}
      <div className="hidden md:flex items-center justify-between max-w-5xl mx-auto px-6 pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Repeatly site
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted">
            Live sync enabled across devices &amp; tabs
          </span>
          <Link
            to={`${basePath}/admin`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-card border border-line px-3 py-1.5 text-xs font-semibold text-accent hover:bg-surface transition-colors shadow-sm"
          >
            Open Admin
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Mobile compact quick bar */}
      <div className="flex md:hidden items-center justify-between bg-brand-deep px-4 py-2 text-[11px] text-white/85">
        <Link to="/" className="font-medium hover:text-white">
          ← Repeatly
        </Link>
        <Link to={`${basePath}/admin`} className="font-semibold text-amber-300">
          Owner Admin →
        </Link>
      </div>

      <PhoneFrame>{phoneContent}</PhoneFrame>
      {modals}
    </div>
  );
}
