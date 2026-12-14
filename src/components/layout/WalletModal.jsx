import { ArrowRight, Gift, Store, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { resolveThemeTokens } from '../../config/theme';
import { Modal } from '../ui/Modal';

export function WalletModal({
  open,
  onClose,
  walletCards = [],
  currentSlug,
  currentBusiness,
  currentCustomer,
}) {
  const navigate = useNavigate();

  const cards =
    walletCards.length > 0
      ? walletCards
      : currentBusiness && currentCustomer
      ? [
          {
            storeSlug: currentSlug || currentBusiness.slug || 'teapost',
            storeName: currentBusiness.name,
            storeAddress: currentBusiness.address,
            storeCode: currentBusiness.storeCode,
            stamps: currentCustomer.stamps ?? 0,
            totalSlots: currentBusiness.totalSlots || 15,
            cardCycle: currentCustomer.cardCycle || 1,
            theme: currentBusiness.theme,
            unlockedRewards: 0,
          },
        ]
      : [];

  const handleOpenStore = (slug) => {
    onClose?.();
    if (!slug || slug === 'teapost') {
      navigate('/app/stamps');
    } else {
      navigate(`/s/${encodeURIComponent(slug)}/app/stamps`);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="My Loyalty Cards" maxWidth="max-w-md">
      <div className="space-y-3">
        <p className="text-xs text-muted">
          Every café or restaurant you visit with{' '}
          <strong className="text-ink">{currentCustomer?.phone || 'your number'}</strong>{' '}
          keeps its own stamp card here.
        </p>

        {cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-6 text-center">
            <Wallet className="mx-auto h-7 w-7 text-muted" />
            <p className="mt-2 text-xs font-medium text-ink">No cards yet</p>
            <p className="mt-1 text-[11px] text-muted">
              Scan any café or restaurant QR code to collect your first stamp.
            </p>
          </div>
        ) : (
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {cards.map((card) => {
              const tokens = resolveThemeTokens(card.theme);
              const pct = Math.min(
                100,
                Math.round(((card.stamps || 0) / (card.totalSlots || 15)) * 100)
              );
              const isCurrent = card.storeSlug === currentSlug;

              return (
                <button
                  key={card.storeSlug}
                  type="button"
                  onClick={() => handleOpenStore(card.storeSlug)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                    isCurrent
                      ? 'border-accent bg-surface ring-1 ring-accent/30'
                      : 'border-line bg-surface/60 hover:border-accent/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: tokens.brand }}
                      >
                        <Store className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-display text-sm font-bold text-ink">
                            {card.storeName}
                          </p>
                          {isCurrent && (
                            <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#111612]">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-muted">
                          Card #{card.cardCycle || 1}
                          {card.storeAddress ? ` · ${card.storeAddress}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-display text-sm font-extrabold text-accent">
                        {card.stamps}/{card.totalSlots}
                      </p>
                      <p className="text-[10px] text-muted">Stamps</p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-card">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: tokens.accent }}
                      />
                    </div>
                    {card.unlockedRewards > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                        <Gift className="h-3 w-3" />
                        {card.unlockedRewards} ready
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
