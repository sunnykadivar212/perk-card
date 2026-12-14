import {
  Award,
  LogIn,
  Phone,
  RotateCcw,
  Save,
  ShieldAlert,
  Stamp,
  Trophy,
  User,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { WalletModal } from '../components/layout/WalletModal';
import { Button } from '../components/ui/Button';
import { useLoyalty } from '../hooks/useLoyalty';

function MemberDetailsForm({ customer, onSave }) {
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, phone });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-line bg-card p-4 shadow-sm space-y-3"
    >
      <h2 className="font-display text-sm font-bold text-ink">
        Current Member Details
      </h2>

      <div>
        <label
          htmlFor="profile-name"
          className="block text-xs font-medium text-muted mb-1"
        >
          Full Name
        </label>
        <input
          id="profile-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="profile-phone"
          className="block text-xs font-medium text-muted mb-1"
        >
          Phone Number
        </label>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="profile-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      <Button type="submit" className="w-full">
        <Save className="h-4 w-4" />
        Save Changes
      </Button>
    </form>
  );
}

export default function Profile({ onToast }) {
  const {
    business,
    customer,
    walletCards,
    storeSlug,
    updateProfile,
    loginOrRegisterCustomer,
    resetDemo,
    isOwner,
  } = useLoyalty();
  const [walletOpen, setWalletOpen] = useState(false);
  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const [switchPhone, setSwitchPhone] = useState('');
  const [switchName, setSwitchName] = useState('');
  const [switchError, setSwitchError] = useState('');

  const handleSave = ({ name, phone }) => {
    updateProfile({ name, phone });
    onToast?.('Profile updated!');
  };

  const handleSwitchOrJoin = async (e) => {
    e.preventDefault();
    const res = await loginOrRegisterCustomer({
      phone: switchPhone,
      name: switchName,
    });
    if (!res.ok) {
      setSwitchError(res.message);
      return;
    }
    setSwitchError('');
    setSwitchPhone('');
    setSwitchName('');
    onToast?.(res.message);
  };

  const handleReset = async () => {
    await resetDemo();
    onToast?.('Demo state reset.');
  };

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={customer?.stamps ?? 0}
        cardCycle={customer?.cardCycle || 1}
        subtitle="Member Profile"
      />

      <div className="flex-1 space-y-4 px-4 py-4">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setWalletOpen(true)}
          className="w-full"
        >
          <Wallet className="h-4 w-4" />
          My Loyalty Cards ({Math.max(1, walletCards.length)})
        </Button>

        {/* Stats summary */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-line bg-card p-3 text-center shadow-sm">
            <Award className="mx-auto h-4 w-4 text-brand-fg" />
            <p className="mt-1 font-display text-lg font-extrabold text-ink">
              {customer?.visits ?? 0}
            </p>
            <p className="text-[10px] font-medium text-muted">Visits</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3 text-center shadow-sm">
            <Stamp className="mx-auto h-4 w-4 text-brand-fg" />
            <p className="mt-1 font-display text-lg font-extrabold text-ink">
              {customer?.totalStampsEarned ?? customer?.stamps ?? 0}
            </p>
            <p className="text-[10px] font-medium text-muted">Total Stamps</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3 text-center shadow-sm">
            <Trophy className="mx-auto h-4 w-4 text-accent" />
            <p className="mt-1 font-display text-lg font-extrabold text-ink">
              {customer?.cardsCompleted ?? 0}
            </p>
            <p className="text-[10px] font-medium text-muted">Cards Done</p>
          </div>
        </div>

        {/* Sign In or Join by Phone */}
        <form
          onSubmit={handleSwitchOrJoin}
          className="rounded-3xl border border-line bg-card p-4 shadow-sm space-y-3"
        >
          <div>
            <h2 className="font-display text-sm font-bold text-ink">
              Switch or Join with Phone
            </h2>
            <p className="text-[11px] text-muted">
              Enter your phone number to load your existing loyalty card or start a new one.
            </p>
          </div>

          <div>
            <label
              htmlFor="switch-phone"
              className="block text-xs font-medium text-muted mb-1"
            >
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="switch-phone"
                type="tel"
                value={switchPhone}
                onChange={(e) => {
                  setSwitchPhone(e.target.value);
                  if (switchError) setSwitchError('');
                }}
                placeholder="+91 98765 43210"
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="switch-name"
              className="block text-xs font-medium text-muted mb-1"
            >
              Your Name (for new members)
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="switch-name"
                type="text"
                value={switchName}
                onChange={(e) => setSwitchName(e.target.value)}
                placeholder="e.g. Ananya Rao"
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {switchError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {switchError}
            </p>
          )}

          <Button type="submit" variant="secondary" className="w-full">
            <LogIn className="h-4 w-4" />
            Open My Card
          </Button>
        </form>

        {/* Edit Current Member Details */}
        <MemberDetailsForm
          key={customer?.id || 'guest'}
          customer={customer}
          onSave={handleSave}
        />

        {/* Sandbox / Owner Quick Links */}
        <div className="rounded-3xl border border-line bg-card p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
              Store &amp; Demo Tools
            </h3>
            <Link
              to={`${basePath}/admin`}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Staff Admin →
            </Link>
          </div>

          {(!storeSlug || storeSlug === 'teapost' || isOwner) && (
            <Button
              variant="outline"
              onClick={handleReset}
              className="w-full text-danger border-danger/30 hover:bg-red-500/15"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </Button>
          )}

          <p className="flex items-start gap-1.5 text-[11px] text-muted">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            Data is stored locally in your browser. Open /admin in a second tab to test live counter stamping and QR verification.
          </p>
        </div>
      </div>

      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        walletCards={walletCards}
        currentSlug={storeSlug}
        currentBusiness={business}
        currentCustomer={customer}
      />
    </div>
  );
}
