import { ArrowLeft, Building2, ChevronRight, KeyRound, Lock, Mail, Store, Unlock } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { BRAND } from '../config/brand';
import { useLoyalty } from '../hooks/useLoyalty';
import { api } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const { loginAsOwner, loginWithPin, demoMode } = useLoyalty();

  const [mode, setMode] = useState('owner'); // owner | cashier | forgot
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeCode, setStoreCode] = useState('');
  const [pin, setPin] = useState('');
  const [resetStep, setResetStep] = useState('request'); // request | confirm
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [ownerStores, setOwnerStores] = useState(null);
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
      if (session.stores && session.stores.length > 1) {
        setOwnerStores(session.stores);
      } else {
        goToStoreAdmin(session.storeSlug);
      }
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

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setResetNotice('');
    setLoading(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setResetStep('confirm');
      setResetNotice(
        res.devResetCode
          ? `Reset code generated (Dev Mode): ${res.devResetCode}`
          : res.message || 'Reset code generated. Check your server logs or email.'
      );
    } catch (err) {
      setError(err.message || 'Could not request password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');
    setResetNotice('');
    setLoading(true);
    try {
      const res = await api.resetPassword({
        email: email.trim(),
        code: resetCode.trim(),
        newPassword,
      });
      setMode('owner');
      setPassword('');
      setResetStep('request');
      setResetCode('');
      setNewPassword('');
      setResetNotice(res.message || 'Password updated! Sign in with your new password.');
    } catch (err) {
      setError(err.message || 'Could not reset password.');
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

        <div className="flex justify-center mb-3">
          <BrandLogo size="md" />
        </div>

        <h1 className="mt-2 font-display text-2xl font-bold text-ink text-center">
          {ownerStores ? 'Choose a Location' : `${BRAND.productName} Merchant Login`}
        </h1>
        <p className="mt-1 text-center text-xs text-muted">
          {ownerStores
            ? `You have ${ownerStores.length} restaurants & cafés under ${email}. Pick one to manage.`
            : 'Sign in as Store Owner for full controls or unlock Counter POS with your Staff PIN.'}
        </p>

        {ownerStores ? (
          <div className="mt-5 space-y-2.5">
            {ownerStores.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => goToStoreAdmin(s.slug)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors hover:border-accent hover:bg-brand-light/30"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand-fg">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{s.name}</p>
                    <p className="truncate text-xs text-muted">
                      <code className="font-mono text-ink/80">{s.storeCode}</code>
                      {s.address ? ` · ${s.address}` : ''}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
              </button>
            ))}
          </div>
        ) : (
          <>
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

            {mode === 'forgot' ? (
              resetStep === 'request' ? (
                <form onSubmit={handleRequestReset} className="mt-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Registered Owner Email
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
                  {error && (
                    <p role="alert" className="text-xs font-medium text-danger">
                      {error}
                    </p>
                  )}
                  <Button type="submit" size="lg" disabled={loading} className="w-full">
                    {loading ? 'Generating Code...' : 'Send Reset Code'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('owner');
                      setError('');
                    }}
                    className="w-full text-center text-xs font-medium text-muted hover:text-ink"
                  >
                    ← Back to Owner Login
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="mt-5 space-y-3.5">
                  {resetNotice && (
                    <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                      {resetNotice}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      6-Digit Reset Code
                    </label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="123456"
                      className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 font-mono text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      New Password (min 6 chars)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  {error && (
                    <p role="alert" className="text-xs font-medium text-danger">
                      {error}
                    </p>
                  )}
                  <Button type="submit" size="lg" disabled={loading} className="w-full">
                    {loading ? 'Updating...' : 'Update Password'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('owner');
                      setResetStep('request');
                      setError('');
                    }}
                    className="w-full text-center text-xs font-medium text-muted hover:text-ink"
                  >
                    ← Back to Owner Login
                  </button>
                </form>
              )
            ) : mode === 'owner' ? (
          <form onSubmit={handleOwnerLogin} className="mt-5 space-y-3.5">
            {resetNotice && (
              <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                {resetNotice}
              </p>
            )}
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
                  placeholder="owner@yourcafe.com"
                  className="min-h-[44px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setResetStep('request');
                    setError('');
                    setResetNotice('');
                  }}
                  className="text-[11px] font-semibold text-accent hover:underline"
                >
                  Forgot password?
                </button>
              </div>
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

            {demoMode && (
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
            )}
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
          </>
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
