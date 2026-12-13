import { BadgeCheck, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { normalizePhone } from '../../utils/codes';

export function MemberPassCard({ customer, business }) {
  if (!customer) return null;

  const cleanPhone = normalizePhone(customer.phone);
  const passPayload = `STAMPCART-PASS:${cleanPhone || customer.id}`;
  const totalSlots = business?.totalSlots || 15;
  const cycle = customer.cardCycle || 1;

  return (
    <div className="rounded-3xl border border-line bg-card p-5 shadow-soft text-center">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-fg">
        <BadgeCheck className="h-3.5 w-3.5" />
        Member Pass · Card #{cycle}
      </div>

      <h2 className="mt-2.5 font-display text-lg font-bold text-ink">
        {customer.name}
      </h2>
      <p className="text-xs font-medium text-muted">{customer.phone}</p>

      <div className="mx-auto mt-4 inline-flex rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <QRCodeSVG
          value={passPayload}
          size={172}
          level="M"
          fgColor="#1B1B1F"
        />
      </div>

      <div className="mt-4 flex items-center justify-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 font-semibold text-ink">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          {customer.stamps} / {totalSlots} Stamps
        </span>
        {(customer.cardsCompleted || 0) > 0 && (
          <span className="rounded-full bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
            {customer.cardsCompleted} Card{customer.cardsCompleted > 1 ? 's' : ''} Completed
          </span>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Show this QR code to the cashier at checkout. They can scan it to stamp your card or verify your perks instantly.
      </p>
    </div>
  );
}
