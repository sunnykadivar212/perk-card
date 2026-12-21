import { Mail, MessageCircle, Phone, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';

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
            <div className="mt-4 space-y-1.5 text-xs text-muted">
              <p className="font-semibold text-ink">Contact &amp; Help</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-accent" />
                  {BRAND.supportEmail}
                </a>
                <a
                  href={BRAND.supportPhoneHref}
                  className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-accent" />
                  {BRAND.supportPhone}
                </a>
                <a
                  href={BRAND.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-success transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-success" />
                  WhatsApp Help
                </a>
              </div>
            </div>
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
                  Owner Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted">
            <span>© {CURRENT_YEAR} {BRAND.productName}.</span>
            <Link to="/privacy" className="hover:text-accent transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-accent transition-colors">
              Terms
            </Link>
            <Link to="/refund-policy" className="hover:text-accent transition-colors">
              Refund Policy
            </Link>
            <Link to="/contact" className="hover:text-accent transition-colors">
              Contact Us
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={BRAND.supportPhoneHref}
              aria-label="Call support"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted hover:border-accent hover:text-accent transition-colors"
            >
              <Phone className="h-4 w-4" />
            </a>
            <a
              href={BRAND.whatsappUrl}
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
