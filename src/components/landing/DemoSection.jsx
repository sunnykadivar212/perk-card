import { ExternalLink, RotateCcw, Stamp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLoyalty } from '../../hooks/useLoyalty';
import { CustomerAppShell } from '../layout/CustomerAppShell';
import { Button } from '../ui/Button';

export function DemoSection() {
  const { customer, business, addStamp, resetDemo } = useLoyalty();

  return (
    <section id="demo" className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5 text-center lg:text-left">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">
              Interactive Live Demo
            </p>
            <h2 className="font-display text-3xl font-extrabold text-ink sm:text-4xl">
              Tap around the real Tea Post app
            </h2>
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              This isn&apos;t a static screenshot. Switch between <strong>Rewards</strong> and <strong>Menu</strong>, search coffee items, scan the demo store code, or simulate stamping from the counter right here.
            </p>

            <div className="rounded-3xl border border-line bg-card p-5 shadow-soft text-left space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted">
                  Active Customer ({customer?.name})
                </span>
                <span className="font-display text-sm font-bold text-accent">
                  {customer?.stamps ?? 0} of {business.totalSlots} Stamps
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => addStamp(1, 'Counter demo button')}
                >
                  <Stamp className="h-4 w-4" />
                  Simulate +1 Stamp
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => resetDemo()}
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo
                </Button>
              </div>

              <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted">
                  Test live cross-tab sync:
                </span>
                <div className="flex gap-3">
                  <Link
                    to="/app/stamps"
                    className="font-semibold text-brand-fg hover:underline inline-flex items-center gap-1"
                  >
                    Full App <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    to="/admin"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent hover:underline inline-flex items-center gap-1"
                  >
                    Open Admin (PIN 1234) <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex justify-center">
            <CustomerAppShell embedded />
          </div>
        </div>
      </div>
    </section>
  );
}
