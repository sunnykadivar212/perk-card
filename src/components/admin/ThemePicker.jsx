import { Check, Palette } from 'lucide-react';
import { DEFAULT_THEME, THEME_PRESETS } from '../../config/theme';

export function ThemePicker({ value, onChange }) {
  const current = value || DEFAULT_THEME;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
          <Palette className="h-3.5 w-3.5 text-brand" />
          Store Brand Theme
        </p>
        <span className="text-[11px] font-medium text-muted">
          Updates customer card &amp; POS
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {THEME_PRESETS.map((preset) => {
          const active =
            current.id === preset.id ||
            (current.brand?.toLowerCase() === preset.brand.toLowerCase() &&
              current.accent?.toLowerCase() === preset.accent.toLowerCase());

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange?.(preset)}
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors ${
                active
                  ? 'border-accent bg-brand-light/60 ring-1 ring-accent/30'
                  : 'border-line bg-surface hover:border-accent/40'
              }`}
            >
              <span className="flex shrink-0 -space-x-1.5">
                <span
                  className="h-5 w-5 rounded-full border border-white/50 shadow-sm"
                  style={{ backgroundColor: preset.brand }}
                />
                <span
                  className="h-5 w-5 rounded-full border border-white/50 shadow-sm"
                  style={{ backgroundColor: preset.accent }}
                />
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">
                {preset.name}
              </span>
              {active && <Check className="h-3.5 w-3.5 shrink-0 text-accent" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface px-3.5 py-2.5">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
          <input
            type="color"
            value={current.brand || DEFAULT_THEME.brand}
            onChange={(e) =>
              onChange?.({
                ...current,
                id: 'custom',
                brand: e.target.value,
              })
            }
            className="h-7 w-7 cursor-pointer rounded-lg border border-line bg-transparent p-0"
          />
          Primary Color
        </label>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
          <input
            type="color"
            value={current.accent || DEFAULT_THEME.accent}
            onChange={(e) =>
              onChange?.({
                ...current,
                id: 'custom',
                accent: e.target.value,
              })
            }
            className="h-7 w-7 cursor-pointer rounded-lg border border-line bg-transparent p-0"
          />
          Accent Color
        </label>
      </div>
    </div>
  );
}
