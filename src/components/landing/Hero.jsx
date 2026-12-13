import { motion } from 'framer-motion';
import { ArrowRight, Check, Gift, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { Button } from '../ui/Button';

export function Hero() {
  const [demoCount, setDemoCount] = useState(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return prefersReduced ? 10 : 1;
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const id = window.setInterval(() => {
      setDemoCount((prev) => (prev >= 12 ? 1 : prev + 1));
    }, 950);

    return () => window.clearInterval(id);
  }, []);

  const slots = Array.from({ length: 15 }, (_, i) => i + 1);

  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-brand/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -left-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-7 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-accent shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Zero app downloads · Ready in 5 minutes
          </div>

          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl leading-[1.08]">
            {BRAND.tagline}
          </h1>

          <p className="mt-5 max-w-xl mx-auto lg:mx-0 text-base leading-relaxed text-muted sm:text-lg">
            {BRAND.subTagline}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
            <a href="#demo" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto">
                Try Live Demo
                <ArrowRight className="h-4 w-4" />
              </Button>
            </a>
            <Link to="/app/stamps" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                Open Stamp Card
              </Button>
            </Link>
            <Link to="/admin" className="w-full sm:w-auto">
              <Button size="lg" variant="ghost" className="w-full sm:w-auto">
                Business Admin →
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs font-medium text-muted">
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-success" /> Works on any phone browser
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-success" /> Instant QR counter check-in
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-success" /> Built-in Google review boost
            </span>
          </div>
        </div>

        {/* Animated Phone Mockup */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-[320px] rounded-[38px] bg-[#0B0E0C] p-2.5 shadow-phone ring-1 ring-white/10">
            <div className="overflow-hidden rounded-[30px] bg-bg">
              <div
                className="px-4 pt-6 pb-5 text-white"
                style={{
                  background: 'linear-gradient(135deg, var(--brand-deep) 0%, var(--brand-rich) 100%)',
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/logo.svg"
                      alt="Tea Post"
                      className="h-9 w-9 rounded-full bg-white p-0.5"
                    />
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/75">
                        Loyalty Card
                      </p>
                      <p className="font-display text-sm font-bold">Tea Post</p>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/15 px-2.5 py-1 text-xs font-bold">
                    {demoCount} of 15 Stamps
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="rounded-2xl border border-line bg-card p-3 shadow-sm">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-ink">
                      STAMP CARD
                    </span>
                    <span className="text-[11px] font-semibold text-accent">
                      {demoCount >= 10 ? '20% OFF Unlocked!' : `${10 - demoCount} to reward`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map((n) => {
                      const filled = n <= demoCount;
                      const isMilestone = n === 10 || n === 15;
                      if (isMilestone) {
                        return (
                          <motion.div
                            key={n}
                            animate={{ scale: filled ? [1, 1.12, 1] : 1 }}
                            transition={{ duration: 0.35 }}
                            className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-[10px] font-bold ${
                              filled
                                ? 'border-accent bg-accent text-[#111612] shadow-sm'
                                : 'border-accent/35 bg-accent/10 text-accent'
                            }`}
                          >
                            <Gift className="h-4 w-4" />
                            <span>{n}</span>
                          </motion.div>
                        );
                      }
                      return filled ? (
                        <motion.div
                          key={n}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          className="flex aspect-square items-center justify-center rounded-xl bg-brand text-white"
                        >
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </motion.div>
                      ) : (
                        <div
                          key={n}
                          className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-line text-[10px] font-semibold text-muted/60"
                        >
                          {n}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-2xl bg-accent px-3 py-2.5 text-center font-display text-xs font-bold text-[#111612]">
                  {demoCount >= 10
                    ? 'Reward ready! Tap to redeem 20% OFF'
                    : `Collect ${10 - demoCount} more for 20% OFF`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
