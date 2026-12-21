import { ArrowLeft, Check, KeyRound, Lock, Mail, QrCode, Store, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ThemePicker } from '../components/admin/ThemePicker';
import { Button } from '../components/ui/Button';
import { BRAND } from '../config/brand';
import { DEFAULT_THEME } from '../config/theme';
import { useLoyalty } from '../hooks/useLoyalty';
import { PLAN_PRICING } from '../utils/razorpay';

const PLANS = [
  { id: 'trial', name: 'Free Trial', monthly: PLAN_PRICING.trial.monthly, yearly: PLAN_PRICING.trial.yearly, summary: '1 store · 100 cards · 1 reward only' },
  { id: 'starter', name: 'Starter', monthly: PLAN_PRICING.starter.monthly, yearly: PLAN_PRICING.starter.yearly, summary: '1 store · 1,000 cards · up to 5 rewards' },
  { id: 'growth', name: 'Growth', monthly: PLAN_PRICING.growth.monthly, yearly: PLAN_PRICING.growth.yearly, summary: 'Unlimited cards, rewards & CSV' },
  { id: 'pro', name: 'Pro', monthly: PLAN_PRICING.pro.monthly, yearly: PLAN_PRICING.pro.yearly, summary: 'Up to 5 branches & custom branding' },
];

export default function Signup() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signupStore, payAndActivatePlan } = useLoyalty();

  const params = new URLSearchParams(location.search);
  const initialPlan = PLANS.some((p) => p.id === params.get('plan'))
    ? params.get('plan')
    : 'growth';
  const initialBilling = params.get('billing') === 'monthly' ? 'monthly' : 'yearly';

  const [plan, setPlan] = useState(initialPlan);
  const [billingCycle, setBillingCycle] = useState(initialBilling);
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('1234');
  const [totalSlots, setTotalSlots] = useState(10);
  const [amountPerStamp, setAmountPerStamp] = useState(200);
  const [theme, setTheme] = useState(DEFAULT_THEME);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingPayment, setPendingPayment] = useState(null);

  const handleCompletePayment = async (pending = pendingPayment) => {
    if (!pending) return;
    setError('');
    setSubmitting(true);
    try {
      const payRes = await payAndActivatePlan({
        plan: pending.plan,
        billingCycle: pending.billingCycle,
        slugOverride: pending.storeSlug,
      });
      if (payRes?.ok) {
        navigate(`/s/${encodeURIComponent(pending.storeSlug)}/admin`);
      } else {
        setError(
          payRes?.cancelled
            ? 'Payment cancelled. Complete Razorpay checkout to activate your selected plan, or continue on Free Trial.'
            : payRes?.message || 'Payment could not be completed.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await signupStore({
        businessName,
        address,
        ownerName,
        email,
        password,
        pin,
        plan,
        billingCycle,
        totalSlots: Number(totalSlots) || 10,
        amountPerStamp: Number(amountPerStamp) || 0,
        theme,
      });
      if (res.requiresPayment) {
        const pending = {
          storeSlug: res.storeSlug,
          plan: res.intendedPlan,
          billingCycle: res.billingCycle || billingCycle,
        };
        setPendingPayment(pending);
        const payRes = await payAndActivatePlan({
          plan: pending.plan,
          billingCycle: pending.billingCycle,
          slugOverride: pending.storeSlug,
        });
        if (payRes?.ok) {
          navigate(`/s/${encodeURIComponent(res.storeSlug)}/admin`);
        } else {
          setError(
            payRes?.cancelled
              ? 'Store created on Free Trial. Complete Razorpay checkout below to activate your paid plan, or continue on Free Trial.'
              : payRes?.message || 'Store created on Free Trial, but payment failed.'
          );
        }
      } else {
        navigate(`/s/${encodeURIComponent(res.storeSlug)}/admin`);
      }
    } catch (err) {
      setError(err.message || 'Could not create store.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {BRAND.productName}
          </Link>
          <Link
            to="/login"
            className="text-xs font-semibold text-accent hover:underline"
          >
            Already have a store? Sign in →
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Plan Picker */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl border border-line bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-display text-lg font-bold text-ink">
                    Launch Your Loyalty Card
                  </h1>
                  <p className="text-xs text-muted">
                    Select a plan for your café or restaurant
                  </p>
                </div>
              </div>

              <div className="mt-4 inline-flex w-full rounded-xl bg-surface p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`flex-1 rounded-lg py-2 ${
                    billingCycle === 'monthly'
                      ? 'bg-card text-ink shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`flex-1 rounded-lg py-2 ${
                    billingCycle === 'yearly'
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  Yearly (Save 20%)
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {PLANS.map((p) => {
                  const selected = plan === p.id;
                  const price = billingCycle === 'yearly' ? p.yearly : p.monthly;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlan(p.id)}
                      className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                        selected
                          ? 'border-accent bg-brand-light/60 ring-1 ring-accent/40'
                          : 'border-line bg-surface hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-ink flex items-center gap-1.5">
                          {selected && <Check className="h-4 w-4 text-accent" />}
                          {p.name}
                        </span>
                        <span className="font-display text-sm font-extrabold text-accent">
                          {price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}/mo`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">{p.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Store & Owner Account Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-3xl border border-line bg-card p-6 sm:p-7 shadow-soft space-y-4"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Create Your Store Account
              </h2>
              <p className="text-xs text-muted">
                You&apos;ll get an instant customer QR app and staff POS dashboard.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink mb-1">
                  Café or Restaurant Name *
                </label>
                <div className="relative">
                  <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Spice Garden Bistro"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Owner Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Your name"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Location / Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. MG Road, Bengaluru"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Owner Login Email *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@yourcafe.com"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Owner Password (min 6 chars) *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Cashier POS PIN (4–6 digits)
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 font-mono text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Card Stamps
                  </label>
                  <select
                    value={totalSlots}
                    onChange={(e) => setTotalSlots(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-2.5 text-sm text-ink"
                  >
                    <option value={5}>5 (5 Visits → Free Item)</option>
                    <option value={6}>6 (Restaurant)</option>
                    <option value={10}>10 (Café)</option>
                    <option value={15}>15 (High Freq)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    {BRAND.currency}/Stamp
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={amountPerStamp}
                    onChange={(e) => setAmountPerStamp(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-2.5 text-sm text-ink"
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

            {pendingPayment ? (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Button
                  type="button"
                  size="lg"
                  disabled={submitting}
                  onClick={() => handleCompletePayment()}
                >
                  {submitting ? 'Opening Razorpay...' : 'Retry Razorpay Payment'}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  disabled={submitting}
                  onClick={() =>
                    navigate(`/s/${encodeURIComponent(pendingPayment.storeSlug)}/admin`)
                  }
                >
                  Continue on Free Trial →
                </Button>
              </div>
            ) : (
              <Button type="submit" size="lg" disabled={submitting} className="w-full">
                {submitting
                  ? 'Processing...'
                  : plan === 'trial'
                    ? 'Create Store & Launch Dashboard'
                    : 'Create Store & Pay via Razorpay'}
              </Button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
