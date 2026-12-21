import { Check, CreditCard, Plus, Receipt, Save, Store, Trash2, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BRAND } from '../../config/brand';
import { DEFAULT_THEME } from '../../config/theme';
import { formatCurrency } from '../../utils/format';
import { PLAN_PRICING } from '../../utils/razorpay';
import { Button } from '../ui/Button';
import { ThemePicker } from './ThemePicker';

const PLAN_OPTIONS = [
  { id: 'trial', name: 'Free Trial', desc: '1 store · 100 cards · 1 reward' },
  { id: 'starter', name: 'Starter', desc: '1 store · 1,000 cards · 5 rewards' },
  { id: 'growth', name: 'Growth', desc: 'Unlimited cards & rewards · CSV' },
  { id: 'pro', name: 'Pro', desc: '5 locations · Custom branding' },
];

export function BusinessSettings({
  business,
  onUpdateBusiness,
  onAddMenuItem,
  onRemoveMenuItem,
  onChangePlan,
  onFetchPayments,
  onFeedback,
}) {
  const [name, setName] = useState(business.name || '');
  const [shortName, setShortName] = useState(business.shortName || '');
  const [address, setAddress] = useState(business.address || '');
  const [storeCode, setStoreCode] = useState(business.storeCode || '');
  const [totalSlots, setTotalSlots] = useState(business.totalSlots || 15);
  const [amountPerStamp, setAmountPerStamp] = useState(
    business.amountPerStamp ?? 200
  );
  const [cooldownMinutes, setCooldownMinutes] = useState(
    business.selfScanCooldownMinutes ?? 60
  );
  const [pin, setPin] = useState(business.pin || BRAND.demoPin);
  const [theme, setTheme] = useState(business.theme || DEFAULT_THEME);

  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('220');
  const [itemCategory, setItemCategory] = useState('Coffee');
  const [itemDesc, setItemDesc] = useState('');
  const [itemVeg, setItemVeg] = useState(true);
  const [billingCycle, setBillingCycle] = useState(business.billingCycle || 'yearly');
  const [payingPlan, setPayingPlan] = useState(null);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    if (!onFetchPayments) return undefined;
    let cancelled = false;
    onFetchPayments()
      .then((res) => {
        if (!cancelled && Array.isArray(res?.payments)) {
          setPayments(res.payments);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [onFetchPayments]);

  const handleSaveStore = async (e) => {
    e.preventDefault();
    const res = await onUpdateBusiness?.({
      name: name.trim() || business.name,
      shortName: shortName.trim() || name.trim() || business.shortName,
      address: address.trim(),
      storeCode: storeCode.trim().toUpperCase() || business.storeCode,
      totalSlots: Number(totalSlots) || 15,
      amountPerStamp: Number(amountPerStamp) || 0,
      selfScanCooldownMinutes: Number(cooldownMinutes) || 0,
      pin: pin.trim() || BRAND.demoPin,
      theme,
    });
    if (res && res.ok === false) {
      onFeedback?.(res.message || 'Could not save settings.', 'error');
      return;
    }
    onFeedback?.('Store settings saved!');
  };

  const handleAddMenu = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const res = await onAddMenuItem?.({
      name: itemName,
      price: Number(itemPrice) || 0,
      category: itemCategory,
      veg: itemVeg,
      description: itemDesc,
    });
    if (res && res.ok === false) {
      onFeedback?.(res.message || 'Could not add menu item.', 'error');
      return;
    }
    onFeedback?.(`Added "${itemName.trim()}" to menu.`);
    setItemName('');
    setItemDesc('');
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {/* Store Profile & Loyalty Rules */}
      <form
        onSubmit={handleSaveStore}
        className="rounded-3xl border border-line bg-card p-6 shadow-soft space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-light text-brand-fg">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Store &amp; Loyalty Rules
            </h2>
            <p className="text-xs text-muted">
              Customize your shop details, card size, spend rule, and staff PIN.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Business Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Short Header Name
            </label>
            <input
              type="text"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Store Standee Code
            </label>
            <input
              type="text"
              value={storeCode}
              onChange={(e) => setStoreCode(e.target.value.toUpperCase())}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm uppercase text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Stamps per Card (4–30)
            </label>
            <input
              type="number"
              min="4"
              max="30"
              value={totalSlots}
              onChange={(e) => setTotalSlots(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Spend per Stamp ({BRAND.currency})
            </label>
            <input
              type="number"
              min="0"
              value={amountPerStamp}
              onChange={(e) => setAmountPerStamp(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Self-Scan Cooldown (mins)
            </label>
            <input
              type="number"
              min="0"
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1">
              Staff Admin PIN (4–6 digits)
            </label>
            <input
              type="text"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-line pt-4">
          <ThemePicker
            value={theme}
            onChange={(nextTheme) => setTheme(nextTheme)}
          />
        </div>

        <Button type="submit" className="w-full">
          <Save className="h-4 w-4" />
          Save Store Settings
        </Button>

        {onChangePlan && (
          <div className="border-t border-line pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
                <CreditCard className="h-3.5 w-3.5 text-accent" />
                Subscription Plan (Razorpay)
              </p>
              <div className="inline-flex rounded-lg bg-surface p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`rounded-md px-2.5 py-1 ${
                    billingCycle === 'monthly' ? 'bg-card text-ink shadow-sm' : 'text-muted'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`rounded-md px-2.5 py-1 ${
                    billingCycle === 'yearly' ? 'bg-brand text-white shadow-sm' : 'text-muted'
                  }`}
                >
                  Yearly (Save 20%)
                </button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {PLAN_OPTIONS.map((p) => {
                const active = (business.plan || 'growth') === p.id;
                const pricing = PLAN_PRICING[p.id];
                const monthlyRate =
                  billingCycle === 'monthly' ? pricing.monthly : pricing.yearly;
                const isBusy = payingPlan === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={Boolean(payingPlan)}
                    onClick={async () => {
                      if (active && p.id === 'trial') return;
                      setPayingPlan(p.id);
                      try {
                        const res = await onChangePlan({ plan: p.id, billingCycle });
                        if (res?.ok) {
                          onFeedback?.(res.message || `Activated ${p.name} plan.`);
                          onFetchPayments?.()
                            .then((data) => {
                              if (Array.isArray(data?.payments)) {
                                setPayments(data.payments);
                              }
                            })
                            .catch(() => {});
                        } else if (!res?.cancelled) {
                          onFeedback?.(res?.message || 'Could not update plan.', 'error');
                        }
                      } finally {
                        setPayingPlan(null);
                      }
                    }}
                    className={`rounded-2xl border p-2.5 text-left transition-colors disabled:opacity-60 ${
                      active
                        ? 'border-accent bg-brand-light/60'
                        : 'border-line bg-surface hover:border-accent/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1 text-xs font-bold text-ink">
                        {active && <Check className="h-3.5 w-3.5 text-accent" />}
                        {isBusy ? 'Opening Razorpay...' : p.name}
                      </p>
                      <span className="text-[11px] font-bold text-accent">
                        {monthlyRate === 0
                          ? 'Free'
                          : billingCycle === 'yearly'
                            ? `₹${(monthlyRate * 12).toLocaleString('en-IN')}/yr`
                            : `₹${monthlyRate.toLocaleString('en-IN')}/mo`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted">{p.desc}</p>
                  </button>
                );
              })}
            </div>

            {payments.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface/60 p-3 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <Receipt className="h-3.5 w-3.5 text-accent" />
                  Recent Razorpay Payments
                </p>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {payments.slice(0, 5).map((pay) => (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between gap-2 text-[11px] border-b border-line/50 pb-1 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold capitalize text-ink">
                          {pay.plan} ({pay.billingCycle})
                        </span>
                        <span className="ml-2 font-mono text-[10px] text-muted">
                          {pay.razorpayPaymentId || pay.razorpayOrderId}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-ink">
                          ₹{Math.round((pay.amountPaise || 0) / 100).toLocaleString('en-IN')}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            pay.status === 'paid'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {pay.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Menu Manager */}
      <section className="rounded-3xl border border-line bg-card p-6 shadow-soft flex flex-col gap-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-accent">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Menu Items ({(business.menu || []).length})
              </h2>
              <p className="text-xs text-muted">
                Synced live to the customer app&apos;s Menu tab.
              </p>
            </div>
          </div>

          <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {(business.menu || []).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted">
                    {item.category} · {formatCurrency(item.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveMenuItem?.(item.id);
                    onFeedback?.(`Removed ${item.name} from menu.`);
                  }}
                  aria-label={`Remove ${item.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-red-500/15 hover:text-danger transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleAddMenu}
          className="rounded-2xl border border-dashed border-line p-4 space-y-2.5"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-muted">
            Add Menu Item
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Item name"
              className="min-h-[40px] sm:col-span-2 rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
            <input
              type="number"
              min="0"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder="Price"
              className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={itemCategory}
              onChange={(e) => setItemCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
            <input
              type="text"
              value={itemDesc}
              onChange={(e) => setItemDesc(e.target.value)}
              placeholder="Short description"
              className="min-h-[40px] sm:col-span-2 rounded-xl border border-line bg-surface px-3 text-sm text-ink"
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={itemVeg}
                onChange={(e) => setItemVeg(e.target.checked)}
                className="rounded border-stone-300 text-brand focus:ring-brand"
              />
              Vegetarian
            </label>
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
