import {
  CalendarClock,
  Gift,
  QrCode,
  Smartphone,
  Stamp,
  Star,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Stamp,
    title: 'Digital stamps',
    desc: 'Warm, tactile 15-slot stamp grid with animated checkmarks and live remaining count.',
  },
  {
    icon: QrCode,
    title: 'QR scan',
    desc: 'Built-in camera scanner with instant fallback store code entry if camera access is off.',
  },
  {
    icon: Gift,
    title: 'Milestone rewards',
    desc: 'Set multiple reward tiers (e.g. 20% off on stamp 10, 50% off on stamp 15) with gift tiles.',
  },
  {
    icon: CalendarClock,
    title: 'Reward expiry',
    desc: 'Real-date validity windows automatically flag expired promos and keep urgency clear.',
  },
  {
    icon: Star,
    title: 'Google review & social follow',
    desc: 'One-tap Google Review, Instagram, and WhatsApp buttons live right below the stamp card.',
  },
  {
    icon: Smartphone,
    title: 'Works with no app download',
    desc: 'Runs in Safari or Chrome immediately — customers join in seconds without installing anything.',
  },
];

export function Features() {
  return (
    <section id="features" className="border-y border-line bg-card/60 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Features
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-4xl">
            Everything a neighborhood business needs
          </h2>
          <p className="mt-3 text-sm text-muted sm:text-base">
            Designed to feel friendly for regulars and dead-simple for busy cashiers.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-3xl border border-line bg-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-soft"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-light text-brand-fg">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-ink">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
