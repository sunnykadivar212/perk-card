import { Lock, Mail, ShieldAlert, Unlock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { Button } from '../ui/Button';
import { Tabs } from '../ui/Tabs';

export function PinGate({
  businessName = 'Tea Post',
  storeSlug = 'teapost',
  demoMode = true,
  onPinLogin,
  onOwnerLogin,
}) {
  const [mode, setMode] = useState('pin'); // pin | owner
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isDefaultStore = demoMode && storeSlug === 'teapost';

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onPinLogin({ pin: pin.trim() });
    } catch (err) {
      setError(err.message || 'Incorrect staff PIN.');
    } finally {
      setLoading(false);
    }
  };

  const handleOwnerSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onOwnerLogin({ email: email.trim(), password });
    } catch (err) {
      setError(err.message || 'Invalid owner email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-7 shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand-fg">
          <Lock className="h-7 w-7" />
        </div>

        <h1 className="mt-4 text-center font-display text-2xl font-bold text-ink">
          {businessName} Admin
        </h1>
        <p className="mt-1.5 text-center text-sm text-muted">
          Staff PIN opens Counter POS (Cashier). Owner Login unlocks Rewards, Settings &amp; Plan controls.
        </p>

        <div className="mt-5">
          <Tabs
            tabs={[
              { id: 'pin', label: 'Staff PIN (Cashier)' },
              { id: 'owner', label: 'Owner Account' },
            ]}
            activeTab={mode}
            onChange={(next) => {
              setMode(next);
              setError('');
            }}
            variant="segmented"
            layoutId="admin-gate-tab"
          />
        </div>

        {mode === 'pin' ? (
          <form onSubmit={handlePinSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-pin-input"
                className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5"
              >
                Staff PIN
              </label>
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder={isDefaultStore ? `Enter ${BRAND.demoPin}` : 'Enter PIN'}
                className="min-h-[48px] w-full rounded-2xl border border-line bg-surface px-4 text-center font-mono text-xl tracking-[0.4em] text-ink focus:border-accent focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-center text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              <Unlock className="h-4 w-4" />
              {loading ? 'Verifying...' : 'Unlock Counter POS'}
            </Button>

            {isDefaultStore && (
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                className="w-full"
                onClick={async () => {
                  setPin(BRAND.demoPin);
                  setLoading(true);
                  try {
                    await onPinLogin({ pin: BRAND.demoPin });
                  } catch (err) {
                    setError(err.message);
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Quick Cashier Login (PIN: {BRAND.demoPin})
              </Button>
            )}
          </form>
        ) : (
          <form onSubmit={handleOwnerSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Owner Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@teapost.demo"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Owner Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-center text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              <Unlock className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In as Owner'}
            </Button>

            {isDefaultStore && (
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                className="w-full"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await onOwnerLogin({
                      email: 'owner@teapost.demo',
                      password: 'teapost123',
                    });
                  } catch (err) {
                    setError(err.message);
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Quick Demo Owner Login
              </Button>
            )}
          </form>
        )}

        <div className="mt-6 flex items-start gap-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 p-3 text-xs text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-accent" />
          <span>
            <strong>Role separation:</strong> Cashiers can stamp &amp; verify codes. Owners can also edit rewards, menu, PIN, and billing plans.
          </span>
        </div>

        <div className="mt-4 text-center">
          <Link to="/" className="text-xs font-semibold text-muted hover:text-brand">
            ← Back to {BRAND.productName} home
          </Link>
        </div>
      </div>
    </div>
  );
}
