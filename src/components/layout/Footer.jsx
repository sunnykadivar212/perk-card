import { Mail, MessageCircle, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { InstagramIcon } from '../ui/SocialIcons';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="border-t border-line bg-card">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
                <QrCode className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold text-ink">
                {BRAND.productName}
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              Digital loyalty stamp cards built for neighborhood cafés, salons, and local shops. Replace paper punch cards in five minutes.
            </p>
            <p className="mt-3 text-xs text-muted">
              Demo security notice: Business Admin PIN (<code className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink">{BRAND.demoPin}</code>) is for interactive demonstration only.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Product</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted">
              <li>
                <a href="#how-it-works" className="hover:text-brand transition-colors">
                  How it works
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-brand transition-colors">
                  Features
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-brand transition-colors">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-brand transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-ink">Interactive Demo</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/app/stamps" className="hover:text-brand transition-colors">
                  Customer Stamp Card
                </Link>
              </li>
              <li>
                <Link to="/app/rewards" className="hover:text-brand transition-colors">
                  Rewards &amp; Redeem
                </Link>
              </li>
              <li>
                <Link to="/app/scan" className="hover:text-brand transition-colors">
                  QR Scanner
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-brand transition-colors">
                  Owner Admin (PIN {BRAND.demoPin})
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row">
          <p className="text-xs text-muted">
            © {CURRENT_YEAR} {BRAND.productName}. Sample demo featuring Tea Post.
          </p>
          <div className="flex items-center gap-3">
            <a
              href="https://instagram.com/example"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:border-accent hover:text-accent transition-colors"
            >
              <InstagramIcon className="h-4 w-4" />
            </a>
            <a
              href="https://wa.me/910000000000"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:border-success hover:text-success transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
            <a
              href={`mailto:${BRAND.supportEmail}`}
              aria-label="Email support"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:border-accent hover:text-accent transition-colors"
            >
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
