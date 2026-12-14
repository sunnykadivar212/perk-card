import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function CTA() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div
          className="rounded-[32px] border border-white/10 px-6 py-12 text-center text-white shadow-soft sm:px-12 sm:py-16"
          style={{
            background: 'linear-gradient(135deg, var(--brand-deep) 0%, var(--brand) 55%, var(--brand-rich) 100%)',
          }}
        >
          <h2 className="font-display text-2xl font-extrabold sm:text-4xl">
            Ready to replace paper punch cards?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/85 sm:text-base">
            Explore the Tea Post customer card or open the staff admin dashboard to test live counter stamping.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/app/stamps" className="w-full sm:w-auto">
              <Button size="lg" variant="accent" className="w-full sm:w-auto">
                Launch Customer App
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/admin" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Open Admin Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
