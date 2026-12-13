import { Accordion } from '../ui/Accordion';

const FAQ_ITEMS = [
  {
    q: 'Do my customers need to download an app?',
    a: 'No. Customers simply scan your counter QR code with their phone camera and their digital stamp card opens immediately in Safari or Chrome.',
  },
  {
    q: 'How do cashiers give a stamp at checkout?',
    a: 'Staff can either display the counter QR standee for the customer to scan, or open the Admin screen, enter the customer phone number, and tap Stamp (+1 or +2).',
  },
  {
    q: 'How does reward redemption prevent double-use?',
    a: 'When a customer taps Redeem, PerkCard generates a unique 6-character one-time code and QR. Cashiers verify it inside the Admin dashboard so each code can only be claimed once.',
  },
  {
    q: 'Can I customize the number of stamps and reward milestones?',
    a: 'Yes! In the Admin dashboard you can add, edit, or remove milestone tiers (for example 20% off at 10 stamps and 50% off at 15 stamps) along with real expiry dates.',
  },
  {
    q: 'How do I test live cross-tab syncing in this demo?',
    a: 'Open /app/stamps in one browser tab and /admin (PIN 1234) in a second tab. Press Stamp for Aarav Mehta in Admin and watch the stamp card animate live in the first tab.',
  },
  {
    q: 'Can I swap localStorage for a real backend later?',
    a: 'Yes. All persistence is isolated inside src/services/api.js so you can connect REST, Supabase, or Firebase without rewriting the UI components.',
  },
];

export function FAQ() {
  return (
    <section id="faq" className="border-t border-line bg-card/40 py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            FAQ
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-10">
          <Accordion items={FAQ_ITEMS} />
        </div>
      </div>
    </section>
  );
}
