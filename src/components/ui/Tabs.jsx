import { motion } from 'framer-motion';

export function Tabs({
  tabs,
  activeTab,
  onChange,
  layoutId = 'tab-underline',
  variant = 'pill',
  className = '',
}) {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={`relative grid grid-flow-col auto-cols-fr rounded-full bg-card p-1 shadow-soft border border-line ${className}`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`relative z-10 min-h-[40px] rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActive ? 'text-brand-fg' : 'text-muted hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute bottom-1 left-6 right-6 h-0.5 rounded-full bg-accent"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-2xl bg-surface p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isActive ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-card shadow-sm"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
