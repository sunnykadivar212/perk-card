import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';

export function RewardEditor({
  rewards = [],
  totalSlots = 15,
  onAddReward,
  onUpdateReward,
  onRemoveReward,
  onFeedback,
}) {
  const [stampsRequired, setStampsRequired] = useState(5);
  const [label, setLabel] = useState('Free Cookie');
  const [title, setTitle] = useState('Get a Free Cookie on your 5th Visit');
  const [color, setColor] = useState('brand');
  const [expiry, setExpiry] = useState('2026-12-31');
  const [formError, setFormError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!label.trim() || !title.trim()) {
      setFormError('Please enter both a badge label and reward title.');
      return;
    }
    setFormError('');
    const res = await onAddReward({
      stampsRequired: Math.min(totalSlots, Math.max(1, Number(stampsRequired))),
      label,
      title,
      color,
      expiry,
    });
    if (res && res.ok === false) {
      const msg = res.message || 'Could not add reward.';
      setFormError(msg);
      onFeedback?.(msg, 'error');
      return;
    }
    onFeedback?.(`Added milestone reward at ${stampsRequired} stamps!`);
  };

  return (
    <section className="rounded-3xl border border-line bg-card p-6 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            Reward Milestones
          </h2>
          <p className="text-xs text-muted">
            Configure stamp thresholds, discounts, and expiry dates.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {rewards.map((reward) => (
          <div
            key={reward.id}
            className="grid gap-2.5 rounded-2xl border border-line bg-surface p-3.5 sm:grid-cols-12 sm:items-center"
          >
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold uppercase text-muted">
                Stamps
              </label>
              <input
                type="number"
                min="1"
                max={totalSlots}
                value={reward.stampsRequired}
                onChange={(e) =>
                  onUpdateReward({
                    ...reward,
                    stampsRequired: Math.min(
                      totalSlots,
                      Math.max(1, Number(e.target.value))
                    ),
                  })
                }
                className="mt-0.5 min-h-[38px] w-full rounded-xl border border-line bg-card px-2.5 text-sm font-bold text-ink"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[10px] font-semibold uppercase text-muted">
                Badge Label
              </label>
              <input
                type="text"
                value={reward.label}
                onChange={(e) =>
                  onUpdateReward({ ...reward, label: e.target.value })
                }
                className="mt-0.5 min-h-[38px] w-full rounded-xl border border-line bg-card px-2.5 text-sm font-semibold text-ink"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[10px] font-semibold uppercase text-muted">
                Reward Title
              </label>
              <input
                type="text"
                value={reward.title}
                onChange={(e) =>
                  onUpdateReward({ ...reward, title: e.target.value })
                }
                className="mt-0.5 min-h-[38px] w-full rounded-xl border border-line bg-card px-2.5 text-sm text-ink"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold uppercase text-muted">
                Expiry
              </label>
              <input
                type="date"
                value={reward.expiry}
                onChange={(e) =>
                  onUpdateReward({ ...reward, expiry: e.target.value })
                }
                className="mt-0.5 min-h-[38px] w-full rounded-xl border border-line bg-card px-2 text-xs text-ink"
              />
            </div>

            <div className="flex justify-end sm:col-span-1">
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  onRemoveReward(reward.id);
                  onFeedback?.(`Removed ${reward.label}`);
                }}
                aria-label={`Remove ${reward.title}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted hover:bg-red-500/15 hover:text-danger transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add new milestone */}
      <form
        onSubmit={handleAdd}
        className="mt-5 rounded-2xl border border-dashed border-line p-4 space-y-3"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Add New Milestone
        </p>
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-muted mb-1">
              Stamps
            </label>
            <input
              type="number"
              min="1"
              max={totalSlots}
              value={stampsRequired}
              onChange={(e) => setStampsRequired(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-medium text-muted mb-1">
              Badge
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="20% OFF"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>
          <div className="sm:col-span-7">
            <label className="block text-[11px] font-medium text-muted mb-1">
              Reward Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-muted mb-1">
              Badge Colour
            </label>
            <select
              value={color === 'red' ? 'brand' : color}
              onChange={(e) => setColor(e.target.value)}
              aria-label="Badge color"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            >
              <option value="brand">Tea Green</option>
              <option value="amber">Chai Gold</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-medium text-muted mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              aria-label="Reward expiry"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>
          <div className="sm:col-span-4 flex items-end">
            <Button type="submit" size="md" variant="secondary" className="w-full min-h-[42px] whitespace-nowrap">
              <Plus className="h-4 w-4" />
              Add Milestone
            </Button>
          </div>
        </div>
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/15 px-3 py-2.5 text-xs font-medium text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
            <span>{formError}</span>
          </div>
        )}
      </form>
    </section>
  );
}
