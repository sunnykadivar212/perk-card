import { Menu, QrCode, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { Button } from '../ui/Button';

const NAV_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Demo', href: '#demo' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white shadow-sm transition-transform group-hover:scale-105">
            <QrCode className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-ink">
            {BRAND.productName}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink/80 hover:text-accent transition-colors"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/login"
            className="text-sm font-medium text-ink/80 hover:text-accent transition-colors"
          >
            Merchant Login
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/signup">
            <Button size="sm" variant="outline" className="px-4">
              Create Store
            </Button>
          </Link>
          <Link to="/app/stamps">
            <Button size="sm" className="px-4">
              Try Live Demo
            </Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-ink hover:bg-surface md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-card px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="min-h-[44px] flex items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] flex items-center rounded-xl px-3 text-sm font-medium text-ink hover:bg-surface"
            >
              Merchant Login
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] flex items-center rounded-xl px-3 text-sm font-semibold text-accent hover:bg-surface"
            >
              Create Your Store
            </Link>
            <Link
              to="/app/stamps"
              onClick={() => setMobileOpen(false)}
              className="mt-2"
            >
              <Button className="w-full">Try Live Demo</Button>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
