import { ArrowLeft, KeyRound, Lock, Mail, Store, Unlock } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { BRAND } from '../config/brand';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Login() {
  const navigate = useNavigate();
  const { loginAsOwner, loginWithPin } = useLoyalty();

  const [mode, setMode] = useState('owner'); // owner | cashier
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeCode, setStoreCode] = useState('TEAPOST-101');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const goToStoreAdmin = (slug) => {
    if (!slug || slug === 'teapost') {
      navigate('/admin');
    } else {
      navigate(`/s/${encodeURIComponent(slug)}/admin`);
    }
  };

  const handleOwnerLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginAsOwner({ email, password });
      goToStoreAdmin(session.storeSlug);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleCashierLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await loginWithPin({
        storeCode: storeCode.trim().toUpperCase(),
        pin,
      });
      goToStoreAdmin(session.storeSlug);
    } catch (err) {
      setError(err.message || 'Invalid Store Code or PIN.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-7 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Link to="/signup" className="text-xs font-semibold text-accent hover:underline">
            Create Store →
          </Link>
        </div>

        <h1 className="font-display text-2xl font-bold text-ink text-center">
          {BRAND.productName} Merchant Login
        </h1>
        <p className="mt-1 text-center text-xs text-muted">
          Sign in as Store Owner for full controls or unlock Counter POS with your Staff PIN.
        </p>

        <div className="mt-5">
          <Tabs
            tabs={[
              { id: 'owner', label: 'Owner Login' },
              { id: 'cashier', label: 'Cashier PIN' },
            ]}
            activeTab={mode}
            onChange={(next) => {
              setMode(next);
              setError('');
            }}
            variant="segmented"
            layoutId="merchant-login-tab"
          />
        </div>

        {mode === 'owner' ? (
          <form onSubmit={handleOwnerLogin} className="mt-5 space-y-3.5">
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
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              <Unlock className="h-4 w-4" />
              {loading ? 'Signing in...' : 'Sign In as Owner'}
            </Button>

            <button
              type="button"
              onClick={() => {
                setEmail('owner@teapost.demo');
                setPassword('teapost123');
              }}
              className="w-full text-center text-[11px] font-medium text-muted hover:text-brand"
            >
              Fill Tea Post demo owner credentials (owner@teapost.demo / teapost123)
            </button>
          </form>
        ) : (
          <form onSubmit={handleCashierLogin} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Store Code
              </label>
              <div className="relative">
                <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  required
                  value={storeCode}
                  onChange={(e) => setStoreCode(e.target.value.toUpperCase())}
                  placeholder="TEAPOST-101"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 font-mono text-sm uppercase text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Staff PIN
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="1234"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 font-mono text-base tracking-[0.3em] text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" disabled={loading} className="w-full">
              <Unlock className="h-4 w-4" />
              {loading ? 'Unlocking...' : 'Open Counter POS'}
            </Button>
          </form>
        )}

        <div className="mt-5 border-t border-line pt-4 text-center">
          <Link
            to="/superadmin"
            className="text-xs font-semibold text-muted hover:text-accent"
          >
            Platform Operator? Open Super Admin →
          </Link>
        </div>
      </div>
    </div>
  );
}
