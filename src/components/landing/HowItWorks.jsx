import { Gift, QrCode, Smartphone, TrendingUp } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: QrCode,
    title: 'Scan',
    desc: 'Customer scans your counter QR standee in 2 seconds — no App Store download required.',
  },
  {
    step: '02',
    icon: Smartphone,
    title: 'Engage',
    desc: 'They see their branded digital stamp card, live progress caption, and café menu right away.',
  },
  {
    step: '03',
    icon: Gift,
    title: 'Reward',
    desc: 'Hitting milestone 10 or 15 bursts confetti and unlocks a one-time QR reward code.',
  },
  {
    step: '04',
    icon: TrendingUp,
    title: 'Grow',
    desc: 'Turn first-time tasters into weekly regulars and nudge happy guests to leave Google reviews.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            How It Works
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-4xl">
            Four effortless steps at the counter
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-3xl border border-line bg-card p-6 shadow-sm"
              >
                <span className="font-mono text-xs font-bold text-accent/80">
                  {item.step}
                </span>
                <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
