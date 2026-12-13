import {
  CheckCircle2,
  Phone,
  QrCode,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Stamp,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { BRAND } from '../../config/brand';
import { normalizePhone, parseQrPayload } from '../../utils/codes';
import { Scanner } from '../scan/Scanner';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function AddStampPanel({
  business,
  customers = [],
  phone,
  onPhoneChange,
  redemptions = [],
  lastStampAction,
  onAddStampForPhone,
  onUndoLastStamp,
  onVerifyCode,
  onFeedback,
}) {
  const [customerName, setCustomerName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [stampCount, setStampCount] = useState(1);

  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [scanOpen, setScanOpen] = useState(false);

  const cleanInputPhone = normalizePhone(phone);
  const matchedCustomer = useMemo(
    () =>
      cleanInputPhone.length >= 7
        ? customers.find((c) => normalizePhone(c.phone) === cleanInputPhone) || null
        : null,
    [customers, cleanInputPhone]
  );

  const isNewMember = cleanInputPhone.length >= 7 && !matchedCustomer;

  const amountPerStamp = Number(business?.amountPerStamp || 0);
  const suggestedStamps =
    amountPerStamp > 0 && Number(billAmount) >= amountPerStamp
      ? Math.min(10, Math.floor(Number(billAmount) / amountPerStamp))
      : 0;

  const pendingRedemptions = useMemo(
    () => redemptions.filter((r) => !r.verified),
    [redemptions]
  );

  const handleStampSubmit = async (e) => {
    e.preventDefault();
    if (!cleanInputPhone || cleanInputPhone.length < 7) {
      onFeedback?.('Enter a valid customer phone number first.', 'error');
      return;
    }
    const res = await onAddStampForPhone({
      phone,
      name: isNewMember ? customerName : undefined,
      count: stampCount,
      billAmount: billAmount ? Number(billAmount) : undefined,
    });
    if (res && res.ok === false) {
      onFeedback?.(res.message || 'Could not add stamp.', 'error');
      return;
    }
    const label = matchedCustomer?.name || customerName.trim() || phone;
    onFeedback?.(`Added +${stampCount} stamp${stampCount > 1 ? 's' : ''} to ${label}!`);
    setBillAmount('');
    setCustomerName('');
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    const res = await onVerifyCode(verifyCode);
    setVerifyResult(res);
    if (res.ok) {
      setVerifyCode('');
      onFeedback?.(res.message);
    } else {
      onFeedback?.(res.message, 'error');
    }
  };

  const handleAdminQrScan = async (decodedText) => {
    setScanOpen(false);
    const parsed = parseQrPayload(decodedText);

    if (parsed.type === 'member_pass') {
      const scannedDigits = normalizePhone(parsed.value);
      const found = customers.find((c) => normalizePhone(c.phone) === scannedDigits);
      onPhoneChange?.(found ? found.phone : parsed.value);
      setCustomerName('');
      onFeedback?.(
        found
          ? `Loaded ${found.name} (${found.stamps}/${business?.totalSlots || 15} stamps).`
          : `Scanned new member (${parsed.value}). Tap Stamp to register!`
      );
      return;
    }

    if (parsed.type === 'redeem_code' || /^[A-Z0-9]{6}$/.test(parsed.value)) {
      const res = await onVerifyCode(parsed.value);
      setVerifyResult(res);
      onFeedback?.(res.message, res.ok ? 'success' : 'error');
      return;
    }

    onFeedback?.('QR recognized as neither a Member Pass nor a Reward Code.', 'error');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Counter POS Stamp Card */}
      <section className="lg:col-span-2 rounded-3xl border border-line bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Counter POS · Issue Stamp
            </h2>
            <p className="text-xs text-muted">
              Scan a customer&apos;s Member Pass QR or enter their phone number at checkout.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setScanOpen(true)}
          >
            <QrCode className="h-4 w-4" />
            Scan Customer / Reward QR
          </Button>
        </div>

        {/* Quick-select customer chips */}
        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
            Recent Customers
          </p>
          <div className="flex flex-wrap gap-2">
            {customers.slice(0, 5).map((c) => {
              const selected = normalizePhone(phone) === normalizePhone(c.phone);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onPhoneChange?.(c.phone);
                    setCustomerName('');
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors border ${
                    selected
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-ink border-line hover:border-accent/50'
                  }`}
                >
                  {c.name} ({c.stamps}/{business?.totalSlots || 15})
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleStampSubmit} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="admin-phone"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Customer Phone
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="admin-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => onPhoneChange?.(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="min-h-[48px] w-full rounded-2xl border border-line bg-surface pl-10 pr-4 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              {matchedCustomer && (
                <p className="mt-1 text-[11px] font-medium text-success">
                  Member: {matchedCustomer.name} · Card #{matchedCustomer.cardCycle || 1} ({matchedCustomer.stamps}/{business?.totalSlots || 15})
                </p>
              )}
              {isNewMember && (
                <p className="mt-1 text-[11px] font-medium text-accent">
                  New walk-in number — will create a loyalty card automatically.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-bill"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                Bill Amount ({BRAND.currency} optional)
              </label>
              <div className="relative">
                <Receipt className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="admin-bill"
                  type="number"
                  min="0"
                  value={billAmount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBillAmount(val);
                    if (amountPerStamp > 0 && Number(val) >= amountPerStamp) {
                      setStampCount(
                        Math.min(5, Math.floor(Number(val) / amountPerStamp))
                      );
                    }
                  }}
                  placeholder="e.g. 450"
                  className="min-h-[48px] w-full rounded-2xl border border-line bg-surface pl-10 pr-4 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              {suggestedStamps > 0 && (
                <p className="mt-1 text-[11px] text-muted">
                  Auto-selected{' '}
                  <strong className="text-ink">+{suggestedStamps}</strong>{' '}
                  ({BRAND.currency}
                  {amountPerStamp} per stamp)
                </p>
              )}
            </div>
          </div>

          {isNewMember && (
            <div>
              <label
                htmlFor="admin-new-name"
                className="block text-xs font-semibold text-ink mb-1.5"
              >
                New Member Name (optional)
              </label>
              <div className="relative">
                <UserPlus className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="admin-new-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ananya Rao"
                  className="min-h-[46px] w-full rounded-2xl border border-line bg-surface pl-10 pr-4 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">Stamps:</span>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStampCount(n)}
                  className={`min-h-[44px] min-w-[52px] rounded-xl border text-sm font-bold transition-colors ${
                    stampCount === n
                      ? 'border-brand bg-brand-light text-brand-fg'
                      : 'border-line bg-surface text-muted hover:text-ink'
                  }`}
                >
                  +{n}
                </button>
              ))}
            </div>

            <Button type="submit" size="lg" className="flex-1 text-base">
              <Stamp className="h-5 w-5" />
              Stamp (+{stampCount})
            </Button>
          </div>
        </form>

        {lastStampAction && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs">
            <span className="text-muted">
              Last stamped:{' '}
              <strong className="text-ink">
                +{lastStampAction.countAdded} for {lastStampAction.customerName}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                onUndoLastStamp?.(lastStampAction.customerId);
                onFeedback?.(`Undid stamp for ${lastStampAction.customerName}.`);
              }}
              className="inline-flex items-center gap-1 font-semibold text-danger hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo Last Stamp
            </button>
          </div>
        )}
      </section>

      {/* Verify Redemption Code + Pending Queue */}
      <section className="rounded-3xl border border-line bg-card p-6 shadow-soft flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Verify Reward Code
              </h2>
              <p className="text-xs text-muted">
                Enter code, scan QR, or tap a pending claim below.
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifySubmit} className="mt-4 space-y-2.5">
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
              placeholder="e.g. K7M2PX"
              maxLength={8}
              aria-label="Redemption code"
              className="min-h-[48px] w-full rounded-2xl border border-line bg-surface px-4 text-center font-mono text-lg font-bold uppercase tracking-[0.2em] text-ink focus:border-accent focus:outline-none"
            />
            <Button type="submit" variant="secondary" className="w-full">
              Verify Code
            </Button>
          </form>

          {verifyResult && (
            <div
              role="status"
              className={`mt-3 flex items-start gap-2 rounded-2xl border p-3 text-xs ${
                verifyResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-200'
                  : 'border-red-500/30 bg-red-500/15 text-red-200'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{verifyResult.message}</span>
            </div>
          )}
        </div>

        {/* Pending Redemptions Queue */}
        <div className="border-t border-line pt-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2">
            Pending Claims ({pendingRedemptions.length})
          </p>
          {pendingRedemptions.length === 0 ? (
            <p className="text-xs text-muted">
              No unverified reward codes waiting at the counter.
            </p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {pendingRedemptions.map((red) => (
                <div
                  key={red.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink">
                      {red.customerName} · {red.rewardLabel}
                    </p>
                    <p className="font-mono text-[11px] font-semibold text-accent">
                      {red.code}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={async () => {
                      const res = await onVerifyCode(red.code);
                      setVerifyResult(res);
                      onFeedback?.(res.message, res.ok ? 'success' : 'error');
                    }}
                    className="shrink-0 text-xs"
                  >
                    Verify
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        title="Scan Customer or Reward QR"
      >
        <Scanner onScanSuccess={handleAdminQrScan} active={scanOpen} />
      </Modal>
    </div>
  );
}
