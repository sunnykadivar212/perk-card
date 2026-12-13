import { Gift, Stamp, Users } from 'lucide-react';
import { isSameDay } from '../../utils/dates';

export function StatsRow({ customers = [], redemptions = [] }) {
  const stampsGivenToday = customers.reduce((sum, c) => {
    const todayStamps = (c.history || [])
      .filter((h) => h.type === 'stamp' && isSameDay(h.date))
      .reduce((acc, h) => acc + (h.count || 0), 0);
    return sum + todayStamps;
  }, 0);

  const rewardsRedeemedToday = redemptions.filter((r) =>
    isSameDay(r.redeemedAt)
  ).length;

  const newCustomersToday = customers.filter((c) =>
    isSameDay(c.joinedAt)
  ).length;

  const stats = [
    {
      label: 'Stamps Given Today',
      value: stampsGivenToday,
      icon: Stamp,
      tone: 'bg-brand-light text-brand-fg',
    },
    {
      label: 'Rewards Redeemed Today',
      value: rewardsRedeemedToday,
      icon: Gift,
      tone: 'bg-emerald-500/15 text-emerald-300',
    },
    {
      label: 'New Customers Today',
      value: newCustomersToday,
      icon: Users,
      tone: 'bg-amber-500/15 text-amber-300',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="flex items-center gap-4 rounded-3xl border border-line bg-card p-5 shadow-soft"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${stat.tone}`}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted">{stat.label}</p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-ink">
                {stat.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
