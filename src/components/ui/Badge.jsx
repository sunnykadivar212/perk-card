const BADGE_STYLES = {
  brand: 'bg-brand-light text-brand-fg border-brand/30',
  red: 'bg-red-500/15 text-red-400 border-red-500/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  muted: 'bg-surface text-muted border-line',
};

export function Badge({ children, tone = 'brand', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
        BADGE_STYLES[tone] || BADGE_STYLES.brand
      } ${className}`}
    >
      {children}
    </span>
  );
}
