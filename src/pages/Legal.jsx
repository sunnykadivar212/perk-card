import { ArrowLeft, Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/layout/Footer';
import { Navbar } from '../components/layout/Navbar';
import { BRAND } from '../config/brand';

const LEGAL_SECTIONS = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    blocks: [
      {
        heading: '1. Information We Collect',
        body: `${BRAND.productName} collects business owner account details (name, email address, store details) and customer loyalty details (name and phone number provided when joining a participating café or restaurant's stamp card).`,
      },
      {
        heading: '2. How We Use Information',
        body: 'We use your information strictly to operate digital loyalty stamp cards, issue and verify reward redemptions, process merchant subscription payments through Razorpay, and provide customer support.',
      },
      {
        heading: '3. Payments & Security',
        body: 'Subscription payments are processed securely by Razorpay. We do not store card numbers, UPI PINs, or netbanking credentials on our servers. Passwords and staff PINs are stored using salted scrypt cryptographic hashing.',
      },
      {
        heading: '4. Data Sharing & Retention',
        body: 'Customer phone numbers and stamp activity are visible only to the participating store they joined and the authenticated customer session. We never sell personal data to third parties.',
      },
      {
        heading: '5. Contact for Privacy Requests',
        body: `To request data export or deletion, email ${BRAND.supportEmail} or call ${BRAND.supportPhone}.`,
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'December 2026',
    blocks: [
      {
        heading: '1. Platform Service',
        body: `${BRAND.productName} provides QR-based digital loyalty stamp cards and counter verification dashboards for cafés, restaurants, and local merchants.`,
      },
      {
        heading: '2. Merchant Accounts & Plans',
        body: 'Merchants are responsible for keeping their owner passwords, staff PINs, and reward terms accurate. Paid plans (Starter ₹499/mo or ₹4,788/yr, Growth ₹999/mo or ₹9,588/yr, Pro ₹1,999/mo or ₹19,188/yr) unlock higher customer/location limits upon verified payment.',
      },
      {
        heading: '3. Acceptable Use',
        body: 'Merchants and users agree not to misuse check-in codes, attempt unauthorized access to other stores, or use the platform for unlawful goods or services.',
      },
      {
        heading: '4. Service Availability',
        body: 'We strive for continuous uptime and real-time sync, though scheduled maintenance or network interruptions may occasionally occur.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    updated: 'December 2026',
    blocks: [
      {
        heading: '1. Free Trial & Cancellation',
        body: 'Every merchant can start on the 14-day Free Trial with no payment required. Paid subscriptions can be cancelled anytime from the store dashboard or by contacting support.',
      },
      {
        heading: '2. Refund Eligibility',
        body: 'If you were charged in error, experienced a duplicate payment, or request a refund within 7 days of an initial paid subscription without substantial platform usage, contact us with your Razorpay Payment ID.',
      },
      {
        heading: '3. Processing Timeline',
        body: 'Approved refunds are initiated within 3–5 business days back to the original payment method via Razorpay, and typically reflect in 5–7 business days depending on your bank.',
      },
      {
        heading: '4. How to Request a Refund',
        body: `Email ${BRAND.supportEmail} or message ${BRAND.supportPhone} on WhatsApp with your registered store name and Razorpay payment ID.`,
      },
    ],
  },
  contact: {
    title: 'Contact & Support',
    updated: 'Available 7 days a week',
    blocks: [
      {
        heading: 'Merchant & Customer Support',
        body: `Need help setting up your café, adding multiple branches, or resolving a Razorpay billing question? Reach out directly using the channels below.`,
      },
      {
        heading: 'Support Hours',
        body: 'Monday – Sunday, 9:00 AM to 8:00 PM IST. Typical email response time is under 12 hours.',
      },
    ],
  },
};

export default function Legal({ page = 'privacy' }) {
  const content = LEGAL_SECTIONS[page] || LEGAL_SECTIONS.privacy;

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Navbar />
      <main className="flex-1 py-12 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-accent mb-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {BRAND.productName}
          </Link>

          <div className="rounded-3xl border border-line bg-card p-6 sm:p-10 shadow-soft space-y-6">
            <div className="border-b border-line pb-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-fg mb-3">
                <ShieldCheck className="h-3.5 w-3.5" />
                {BRAND.productName} Legal &amp; Support
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                {content.title}
              </h1>
              <p className="mt-1 text-xs text-muted">Last updated: {content.updated}</p>
            </div>

            <div className="space-y-5">
              {content.blocks.map((b) => (
                <section key={b.heading} className="space-y-1.5">
                  <h2 className="font-display text-base font-bold text-ink">{b.heading}</h2>
                  <p className="text-sm leading-relaxed text-muted">{b.body}</p>
                </section>
              ))}
            </div>

            <div className="rounded-2xl border border-line bg-surface p-4 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Direct Contact Details
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <a
                  href={`mailto:${BRAND.supportEmail}`}
                  className="inline-flex items-center gap-2 font-semibold text-ink hover:text-accent transition-colors"
                >
                  <Mail className="h-4 w-4 text-accent" />
                  {BRAND.supportEmail}
                </a>
                <a
                  href={BRAND.supportPhoneHref}
                  className="inline-flex items-center gap-2 font-semibold text-ink hover:text-accent transition-colors"
                >
                  <Phone className="h-4 w-4 text-accent" />
                  {BRAND.supportPhone}
                </a>
                <a
                  href={BRAND.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-ink hover:text-success transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-success" />
                  WhatsApp Support
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
