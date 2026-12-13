export function ScreenHeader({ business, stamps, cardCycle = 1, subtitle }) {
  const totalSlots = business?.totalSlots || 15;
  const displayName = business?.shortName || business?.name || 'Tea Post';

  return (
    <header
      className="relative px-5 pt-7 pb-6 text-white"
      style={{
        background: 'linear-gradient(135deg, var(--brand-deep) 0%, var(--brand) 55%, var(--brand-rich) 100%)',
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-md ring-2 ring-white/25">
            <img
              src={business?.logo || '/logo.svg'}
              alt={`${business?.name || 'Tea Post'} logo`}
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-white/75">
              {subtitle || 'Loyalty Card'}
              {cardCycle > 1 ? ` · Card #${cardCycle}` : ''}
            </p>
            <h1 className="font-display text-lg font-bold leading-tight text-white">
              {displayName}
            </h1>
          </div>
        </div>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="rounded-2xl bg-white/15 px-3.5 py-2 text-right backdrop-blur-sm border border-white/15"
        >
          <p className="font-display text-base font-bold leading-none text-white sm:text-lg">
            {stamps} of {totalSlots} Stamps
          </p>
          <p className="mt-1 text-[10px] font-medium text-white/80">
            {totalSlots - stamps > 0
              ? `${totalSlots - stamps} left on card`
              : 'Card completed!'}
          </p>
        </div>
      </div>
    </header>
  );
}
