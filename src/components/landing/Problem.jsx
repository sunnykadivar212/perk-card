import { AlertTriangle, FileX2, TrendingDown } from 'lucide-react';

const PROBLEMS = [
  {
    icon: FileX2,
    title: 'Lost & crumpled cards',
    desc: '80% of paper punch cards end up tossed in a bag or forgotten at home, resetting customer momentum.',
  },
  {
    icon: AlertTriangle,
    title: 'Zero customer insights',
    desc: 'Paper cards never tell you who your regulars are, how often they visit, or which rewards drive return trips.',
  },
  {
    icon: TrendingDown,
    title: 'Missed repeat visits',
    desc: 'Without visible milestones and reminders on their phone, occasional buyers drift to competing cafés.',
  },
];

export function Problem() {
  return (
    <section className="border-y border-line bg-card/60 py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            The Problem
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
            Paper cards get lost. Customers forget. You lose repeat visits.
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PROBLEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl border border-line bg-card p-6 transition-shadow hover:shadow-soft"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand-fg">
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
