import { Check } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

const TIERS = [
  {
    id: 'trial',
    name: 'Free Trial',
    monthly: 0,
    yearly: 0,
    desc: 'Try digital loyalty cards risk-free at your counter.',
    features: [
      '1 store location & custom QR code',
      'Up to 100 active stamp cards',
      '1 milestone reward',
      'Google Review & social links',
    ],
    cta: 'Start Free Trial',
    popular: false,
  },
  {
    id: 'starter',
    name: 'Starter',
    monthly: 499,
    yearly: 399,
    desc: 'Perfect for a single café, bakery, or tea counter.',
    features: [
      '1 store location & custom QR standee',
      'Up to 1,000 active stamp cards',
      'Up to 5 milestone rewards',
      'Spend-per-stamp & cooldown rules',
    ],
    cta: 'Choose Starter',
    popular: false,
  },
  {
    id: 'growth',
    name: 'Growth',
    monthly: 999,
    yearly: 799,
    desc: 'For busy neighborhood spots growing repeat visits every week.',
    features: [
      'Unlimited customers & stamps',
      'Unlimited milestone rewards & expiry',
      'Digital menu tab & CSV export',
      'Cashier PIN + Owner role controls',
    ],
    cta: 'Choose Growth',
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    monthly: 1999,
    yearly: 1599,
    desc: 'Multi-branch brands wanting analytics and custom branding.',
    features: [
      'Up to 5 store locations',
      'Custom store theme & white-label',
      'Priority support & CSV exports',
      'Unlimited rewards, staff & sync',
    ],
    cta: 'Choose Pro',
    popular: false,
  },
];

export function Pricing() {
  const [yearly, setYearly] = useState(true);

  return (
    <section id="pricing" className="border-y border-line bg-card/60 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Pricing
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-4xl">
            Simple plans that pay for themselves in one extra visit
          </h2>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors ${
                !yearly ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setYearly(true)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors ${
                yearly ? 'bg-brand text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Yearly (Save 20%)
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const price = yearly ? tier.yearly : tier.monthly;
            return (
              <div
                key={tier.id}
                className={`relative flex flex-col justify-between rounded-3xl border p-6 ${
                  tier.popular
                    ? 'border-accent bg-card shadow-soft ring-2 ring-accent/25'
                    : 'border-line bg-card/70'
                }`}
              >
                {tier.popular && (
                  <span className="absolute -top-3 right-6 rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#111612]">
                    Most Popular
                  </span>
                )}
                <div>
                  <h3 className="font-display text-xl font-bold text-ink">
                    {tier.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted">{tier.desc}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold text-ink">
                      {price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
                    </span>
                    <span className="text-sm text-muted">
                      {price === 0 ? '/ 14 days' : '/month'}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3">
                    {tier.features.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2.5 text-sm text-ink/85"
                      >
                        <Check className="h-4 w-4 shrink-0 mt-0.5 text-success" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/signup?plan=${tier.id}&billing=${yearly ? 'yearly' : 'monthly'}`}
                  className="mt-8 block"
                >
                  <Button
                    variant={tier.popular ? 'primary' : 'outline'}
                    className="w-full"
                  >
                    {tier.cta}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
