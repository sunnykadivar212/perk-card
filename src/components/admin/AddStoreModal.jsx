import { KeyRound, MapPin, Plus, Sparkles, Store } from 'lucide-react';
import { useState } from 'react';
import { BRAND } from '../../config/brand';
import { DEFAULT_THEME } from '../../config/theme';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ThemePicker } from './ThemePicker';

export function AddStoreModal({
  open,
  onClose,
  locationsUsed = 1,
  maxLocations = 1,
  onUpgradeToPro,
  onCreateStore,
}) {
  const [businessName, setBusinessName] = useState('');
  const [shortName, setShortName] = useState('');
  const [address, setAddress] = useState('');
  const [totalSlots, setTotalSlots] = useState(10);
  const [amountPerStamp, setAmountPerStamp] = useState(200);
  const [pin, setPin] = useState('1234');
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [upgradeToPro, setUpgradeToPro] = useState(maxLocations < 5);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const needsProUpgrade = locationsUsed >= maxLocations && maxLocations < 5;
  const atProCap = locationsUsed >= maxLocations && maxLocations >= 5;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setError('Enter a restaurant or café name.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      if (needsProUpgrade) {
        if (!upgradeToPro) {
          setError('Upgrade to Pro to add more locations.');
          return;
        }
        if (onUpgradeToPro) {
          const payRes = await onUpgradeToPro();
          if (!payRes?.ok) {
            setError(
              payRes?.cancelled
                ? 'Payment cancelled. Complete Razorpay checkout to unlock Pro (5 locations).'
                : payRes?.message || 'Pro upgrade payment failed.'
            );
            return;
          }
        }
      }

      const res = await onCreateStore({
        businessName: businessName.trim(),
        shortName: shortName.trim(),
        address: address.trim(),
        totalSlots: Number(totalSlots) || 10,
        amountPerStamp: Math.max(0, Number(amountPerStamp) || 0),
        pin: pin.trim() || '1234',
        theme,
        upgradeToPro: needsProUpgrade ? upgradeToPro : false,
      });
      setBusinessName('');
      setShortName('');
      setAddress('');
      setPin('1234');
      onClose?.(res);
    } catch (err) {
      setError(err.message || 'Could not add restaurant or café.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => onClose?.()}
      title="Add Restaurant or Café"
      maxWidth="max-w-lg"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
      >
        <div className="flex items-center justify-between rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-ink">Locations used on your account</span>
          <span className="rounded-full bg-brand-light px-2.5 py-0.5 font-bold text-brand-fg">
            {locationsUsed} / {maxLocations}
          </span>
        </div>

        {needsProUpgrade && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs space-y-2">
            <div className="flex items-start gap-2 text-amber-200">
              <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-accent" />
              <p>
                Your current plan includes <strong>1 location</strong>. Upgrade to the{' '}
                <strong>Pro plan</strong> (₹1,599/mo billed yearly · up to 5 locations) via Razorpay to add more restaurants or cafés under this owner account.
              </p>
            </div>
            <label className="flex items-center gap-2 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={upgradeToPro}
                onChange={(e) => setUpgradeToPro(e.target.checked)}
                className="h-4 w-4 rounded accent-brand"
              />
              Upgrade my account to Pro and create this location
            </label>
          </div>
        )}

        {atProCap && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs text-red-200">
            You have reached the Pro plan limit of {maxLocations} locations. Contact support for enterprise multi-branch plans.
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink">
              Restaurant or Café Name *
            </label>
            <div className="relative">
              <Store className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                required
                disabled={atProCap}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Tea Post Indiranagar"
                className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Short Header Name
            </label>
            <input
              type="text"
              disabled={atProCap}
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="Optional (auto from name)"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Branch Address
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                disabled={atProCap}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 100ft Road, Indiranagar"
                className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Stamps per Card (4–30)
            </label>
            <input
              type="number"
              min={4}
              max={30}
              disabled={atProCap}
              value={totalSlots}
              onChange={(e) => setTotalSlots(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Spend per Stamp ({BRAND.currency})
            </label>
            <input
              type="number"
              min={0}
              disabled={atProCap}
              value={amountPerStamp}
              onChange={(e) => setAmountPerStamp(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-ink">
              Branch Staff Counter PIN (4–8 chars)
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                inputMode="numeric"
                minLength={4}
                maxLength={8}
                required
                disabled={atProCap}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 font-mono text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-3">
          <ThemePicker value={theme} onChange={setTheme} />
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onClose?.()}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || atProCap || (needsProUpgrade && !upgradeToPro)}
          >
            <Plus className="h-4 w-4" />
            {submitting
              ? 'Processing...'
              : needsProUpgrade && upgradeToPro
                ? 'Pay & Upgrade to Pro + Create'
                : 'Create Location'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
