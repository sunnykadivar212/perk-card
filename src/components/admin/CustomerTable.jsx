import { Download, Minus, Plus, RotateCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatTimestamp } from '../../utils/dates';
import { Button } from '../ui/Button';

export function CustomerTable({
  customers = [],
  totalSlots = 15,
  onQuickStamp,
  onDeductStamp,
  onStartNewCard,
  onSelectForPos,
  onExportCsv,
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <section className="rounded-3xl border border-line bg-card p-6 shadow-soft">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            Customers ({customers.length})
          </h2>
          <p className="text-xs text-muted">
            Search members by name or phone number, issue quick stamps, or reset completed cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or phone..."
              aria-label="Search customers"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          {onExportCsv && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onExportCsv}
              className="min-h-[42px]"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <th className="py-3 pr-4 font-semibold">Customer</th>
              <th className="py-3 px-3 font-semibold">Card Progress</th>
              <th className="py-3 px-3 font-semibold">Visits</th>
              <th className="py-3 px-3 font-semibold">Last Activity</th>
              <th className="py-3 pl-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60">
            {filtered.map((c) => {
              const latest = c.history?.[0];
              const pct = Math.min(100, Math.round((c.stamps / totalSlots) * 100));
              const isFull = c.stamps >= totalSlots;
              return (
                <tr key={c.id} className="hover:bg-surface/60">
                  <td className="py-3.5 pr-4">
                    <button
                      type="button"
                      onClick={() => onSelectForPos?.(c)}
                      className="text-left group"
                    >
                      <p className="font-semibold text-ink group-hover:text-accent transition-colors">
                        {c.name}
                      </p>
                      <p className="text-xs text-muted">{c.phone}</p>
                    </button>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-accent">
                        {c.stamps}/{totalSlots}
                      </span>
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-surface">
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Card #{c.cardCycle || 1}
                      {(c.cardsCompleted || 0) > 0
                        ? ` · ${c.cardsCompleted} completed`
                        : ''}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-ink">{c.visits ?? 0}</td>
                  <td className="py-3.5 px-3 text-xs text-muted">
                    {latest ? (
                      <>
                        <p className="text-ink/80 truncate max-w-[200px]">
                          {latest.note}
                        </p>
                        <p>{formatTimestamp(latest.date)}</p>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3.5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {c.stamps > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDeductStamp?.(c)}
                          title="Remove 1 stamp"
                          aria-label={`Remove 1 stamp from ${c.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {isFull && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onStartNewCard?.(c)}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          New Card
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onQuickStamp?.(c)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        1 Stamp
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-muted">
                  No customers match &ldquo;{query}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
