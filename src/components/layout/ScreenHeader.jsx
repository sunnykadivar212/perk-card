import { ChevronDown, Wallet } from 'lucide-react';
import { useState } from 'react';
import { BRAND } from '../../config/brand';
import { useLoyalty } from '../../hooks/useLoyalty';
import { WalletModal } from './WalletModal';

export function ScreenHeader({ business, stamps, cardCycle = 1, subtitle }) {
  const { walletCards, storeSlug, customer } = useLoyalty();
  const [walletOpen, setWalletOpen] = useState(false);

  const totalSlots = business?.totalSlots || 15;
  const cardCount = Math.max(1, walletCards?.length || 0);

  return (
    <>
      <header
        className="relative px-5 pt-7 pb-6 text-white"
        style={{
          background:
            'linear-gradient(135deg, var(--brand-deep) 0%, var(--brand) 55%, var(--brand-rich) 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white shadow-md ring-1 ring-white/25 backdrop-blur-sm">
              <Wallet className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium uppercase tracking-wider text-white/75">
                {subtitle || BRAND.productName}
                {cardCycle > 1 ? ` · Card #${cardCycle}` : ''}
              </p>
              <h1 className="truncate font-display text-lg font-bold leading-tight text-white">
                All Stamp Cards
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            aria-live="polite"
            aria-atomic="true"
            aria-label="View and switch all stamp cards"
            className="shrink-0 rounded-2xl bg-white/15 px-3.5 py-2 text-right backdrop-blur-sm border border-white/20 hover:bg-white/25 transition-colors"
          >
            <p className="inline-flex items-center justify-end gap-1 font-display text-sm font-bold leading-none text-white sm:text-base">
              <span>
                {stamps}/{totalSlots} Stamps
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-white/80" />
            </p>
            <p className="mt-1 text-[10px] font-medium text-white/80">
              {cardCount} {cardCount === 1 ? 'Card' : 'Cards'} · Switch
            </p>
          </button>
        </div>
      </header>

      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        walletCards={walletCards}
        currentSlug={storeSlug}
        currentBusiness={business}
        currentCustomer={customer}
      />
    </>
  );
}
