import { formatCurrency } from '../../utils/format';

export function MenuItem({ item }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-card p-3.5 shadow-sm">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            aria-label={item.veg ? 'Vegetarian' : 'Non-vegetarian'}
            title={item.veg ? 'Veg' : 'Non-veg'}
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
              item.veg ? 'border-success' : 'border-danger'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.veg ? 'bg-success' : 'bg-danger'
              }`}
            />
          </span>
          <h3 className="truncate font-display text-sm font-semibold text-ink">
            {item.name}
          </h3>
        </div>
        {item.description && (
          <p className="mt-1 text-xs leading-relaxed text-muted line-clamp-2">
            {item.description}
          </p>
        )}
        <span className="mt-1.5 inline-block rounded-md bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
          {item.category}
        </span>
      </div>

      <div className="shrink-0 text-right">
        <span className="font-display text-sm font-bold text-ink">
          {formatCurrency(item.price)}
        </span>
      </div>
    </div>
  );
}
