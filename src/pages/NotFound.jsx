import { ArrowLeft, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 text-center">
      <div className="max-w-md rounded-3xl border border-line bg-card p-8 shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand-fg">
          <QrCode className="h-7 w-7" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-widest text-accent">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-ink">
          This stamp slot doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm text-muted">
          Head back to the PerkCard landing page or open the Tea Post loyalty card.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link to="/">
            <Button variant="outline" className="w-full sm:w-auto">
              <ArrowLeft className="h-4 w-4" />
              Go Home
            </Button>
          </Link>
          <Link to="/app/stamps">
            <Button className="w-full sm:w-auto">Open Stamp Card</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
