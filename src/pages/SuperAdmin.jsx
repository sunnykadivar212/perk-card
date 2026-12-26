import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Stamp,
  Store,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EditStoreModal } from '../components/superadmin/EditStoreModal';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { Toast } from '../components/ui/Toast';
import { BRAND } from '../config/brand';
import { api, getSuperAdminSession, setSuperAdminSession } from '../services/api';

function SuperAdminLogin({ onLoggedIn, demoMode }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.superAdminLogin({ email, password });
      onLoggedIn(res);
    } catch (err) {
      setError(err.message || 'Invalid Super Admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-7 shadow-soft">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
          <Shield className="h-7 w-7" />
        </div>

        <h1 className="mt-4 text-center font-display text-2xl font-bold text-ink">
          {BRAND.productName} Super Admin
        </h1>
        <p className="mt-1.5 text-center text-xs text-muted">
          Platform operator console to manage all signed-up cafés, restaurants, plans, and store statuses.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Operator Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@tapstamp.demo"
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
            <p role="alert" className="text-center text-xs font-medium text-danger">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={loading} className="w-full">
            <Unlock className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In to Super Admin'}
          </Button>

          {demoMode && (
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={loading}
              onClick={async () => {
                setEmail('admin@tapstamp.demo');
                setPassword('superadmin123');
                setLoading(true);
                try {
                  const res = await api.superAdminLogin({
                    email: 'admin@tapstamp.demo',
                    password: 'superadmin123',
                  });
                  onLoggedIn(res);
                } catch (err) {
                  setError(err.message);
                } finally {
                  setLoading(false);
                }
              }}
            >
              Quick Demo Super Admin Login
            </Button>
          )}
        </form>

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs font-semibold text-muted hover:text-brand">
            ← Back to {BRAND.productName}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SuperAdmin() {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => getSuperAdminSession());
  const [demoMode, setDemoMode] = useState(
    () => import.meta.env.VITE_DEMO_MODE !== 'false'
  );
  const [stores, setStores] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    totalStores: 0,
    activeStores: 0,
    totalCustomers: 0,
    totalStamps: 0,
    totalRedemptions: 0,
    estimatedMrr: 0,
  });
  const [activeTab, setActiveTab] = useState('stores');
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [userQuery, setUserQuery] = useState('');
  const [userStoreFilter, setUserStoreFilter] = useState('all');
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState(null);
  const [confirmDeleteCustomerId, setConfirmDeleteCustomerId] = useState(null);
  const [editingStore, setEditingStore] = useState(null);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, type });
    timerRef.current = window.setTimeout(
      () => setToast(null),
      type === 'error' ? 5000 : 2800
    );
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [storesData, customersData] = await Promise.all([
        api.superAdminGetStores(),
        api.superAdminGetCustomers(),
      ]);
      setStores(storesData.stores || []);
      setSummary(storesData.summary || {});
      setCustomers(customersData.customers || []);
    } catch (err) {
      if (err.status === 401) {
        setSuperAdminSession(null);
        setSession(null);
      } else {
        showToast(err.message || 'Failed to load platform data.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    api
      .getConfig()
      .then((cfg) => {
        if (typeof cfg?.demoMode === 'boolean') setDemoMode(cfg.demoMode);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session?.token) return undefined;
    let cancelled = false;
    Promise.all([api.superAdminGetStores(), api.superAdminGetCustomers()])
      .then(([storesData, customersData]) => {
        if (cancelled) return;
        setStores(storesData.stores || []);
        setSummary(storesData.summary || {});
        setCustomers(customersData.customers || []);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) {
          setSuperAdminSession(null);
          setSession(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [session?.token]);

  const ownerStoreCounts = useMemo(() => {
    const map = new Map();
    for (const s of stores) {
      const key = (s.ownerEmail || '').toLowerCase();
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [stores]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stores.filter((s) => {
      if (planFilter !== 'all' && s.plan !== planFilter) return false;
      if (statusFilter !== 'all' && (s.status || 'active') !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.storeCode.toLowerCase().includes(q) ||
        s.ownerEmail.toLowerCase().includes(q)
      );
    });
  }, [stores, query, planFilter, statusFilter]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (userStoreFilter !== 'all' && c.storeSlug !== userStoreFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.normalizedPhone || '').includes(q) ||
        c.storeName.toLowerCase().includes(q) ||
        c.storeCode.toLowerCase().includes(q)
      );
    });
  }, [customers, userQuery, userStoreFilter]);

  if (!session?.token) {
    return (
      <SuperAdminLogin
        demoMode={demoMode}
        onLoggedIn={(res) =>
          setSession({ token: res.token, email: res.email, role: 'superadmin' })
        }
      />
    );
  }

  const handleUpdateStore = async (slug, patch, msg) => {
    try {
      const res = await api.superAdminUpdateStore(slug, patch);
      setStores(res.stores || []);
      setSummary(res.summary || {});
      showToast(msg);
    } catch (err) {
      showToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleSaveStoreDetails = async (slug, payload) => {
    const res = await api.superAdminUpdateStore(slug, payload);
    setStores(res.stores || []);
    setSummary(res.summary || {});
    showToast(
      payload.newPassword || payload.newPin
        ? `Updated ${payload.name} & credentials.`
        : `Saved changes for ${payload.name}.`
    );
  };

  const handleDeleteStore = async (slug) => {
    try {
      const res = await api.superAdminDeleteStore(slug);
      setStores(res.stores || []);
      setSummary(res.summary || {});
      setCustomers((prev) => prev.filter((c) => c.storeSlug !== slug));
      setConfirmDeleteSlug(null);
      showToast(`Deleted store "${slug}".`);
    } catch (err) {
      showToast(err.message || 'Could not delete store.', 'error');
    }
  };

  const handleDeleteCustomer = async (customerId, name) => {
    try {
      const res = await api.superAdminDeleteCustomer(customerId);
      setCustomers(res.customers || []);
      setStores(res.stores || []);
      setSummary(res.summary || {});
      setConfirmDeleteCustomerId(null);
      showToast(`Removed user "${name}".`);
    } catch (err) {
      showToast(err.message || 'Could not remove user.', 'error');
    }
  };

  const handleImpersonate = async (slug) => {
    try {
      await api.superAdminImpersonateStore(slug);
      const target =
        slug === 'teapost' ? '/admin' : `/s/${encodeURIComponent(slug)}/admin`;
      navigate(target);
    } catch (err) {
      showToast(err.message || 'Could not open store admin.', 'error');
    }
  };

  const statCards = [
    {
      label: 'Total Restaurants',
      value: `${summary.activeStores ?? 0} / ${summary.totalStores ?? 0} active`,
      icon: Store,
      tone: 'bg-brand-light text-brand-fg',
    },
    {
      label: 'Estimated MRR',
      value: `$${summary.estimatedMrr ?? 0}/mo`,
      icon: DollarSign,
      tone: 'bg-emerald-500/15 text-emerald-300',
    },
    {
      label: 'Network Customers',
      value: summary.totalCustomers ?? 0,
      icon: Users,
      tone: 'bg-amber-500/15 text-amber-300',
    },
    {
      label: 'Total Stamps Issued',
      value: summary.totalStamps ?? 0,
      icon: Stamp,
      tone: 'bg-surface text-ink',
    },
  ];

  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base font-bold text-ink sm:text-lg">
                  {BRAND.productName} Platform Console
                </h1>
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Super Admin
                </span>
              </div>
              <p className="text-xs text-muted">Signed in as {session.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/">
              <Button size="sm" variant="ghost">
                <ArrowLeft className="h-4 w-4" />
                Site
              </Button>
            </Link>
            <Button size="sm" variant="outline" onClick={loadData} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/signup">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                New Restaurant
              </Button>
            </Link>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await api.superAdminLogout();
                setSession(null);
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Platform Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex items-center gap-4 rounded-3xl border border-line bg-card p-5 shadow-soft"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.tone}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted">{card.label}</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold text-ink">
                    {card.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Restaurants / All Users Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            tabs={[
              { id: 'stores', label: `Restaurants (${stores.length})` },
              { id: 'users', label: `All Users (${customers.length})` },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
            layoutId="superadmin-main-tab"
          />
        </div>

        {activeTab === 'stores' ? (
          <section className="rounded-3xl border border-line bg-card p-6 shadow-soft">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                All Registered Restaurants &amp; Cafés ({filtered.length})
              </h2>
              <p className="text-xs text-muted">
                Upgrade plans, suspend/reactivate accounts, or jump into any store&apos;s dashboard for support.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search store, code, email..."
                  className="min-h-[40px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                aria-label="Filter by plan"
                className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink"
              >
                <option value="all">All Plans</option>
                <option value="trial">Free Trial</option>
                <option value="starter">Starter</option>
                <option value="growth">Growth</option>
                <option value="pro">Pro</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <th className="py-3 pr-4 font-semibold">Store</th>
                  <th className="py-3 px-3 font-semibold">Owner</th>
                  <th className="py-3 px-3 font-semibold">Plan &amp; Billing</th>
                  <th className="py-3 px-3 font-semibold">Usage</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 pl-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {filtered.map((s) => {
                  const isSuspended = s.status === 'suspended';
                  const appUrl =
                    s.slug === 'teapost'
                      ? '/app/stamps'
                      : `/s/${encodeURIComponent(s.slug)}/app/stamps`;

                  return (
                    <tr key={s.id} className="hover:bg-surface/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink">{s.name}</p>
                        <p className="text-xs text-muted">
                          <code className="font-mono text-ink/80">{s.storeCode}</code> · /s/{s.slug}
                        </p>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-ink">{s.ownerName}</p>
                          {(ownerStoreCounts.get((s.ownerEmail || '').toLowerCase()) || 1) > 1 && (
                            <span className="rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-bold text-brand-fg">
                              {ownerStoreCounts.get((s.ownerEmail || '').toLowerCase())} stores
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">{s.ownerEmail}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={s.plan}
                            onChange={(e) =>
                              handleUpdateStore(
                                s.slug,
                                { plan: e.target.value },
                                `Updated ${s.name} to ${e.target.value} plan.`
                              )
                            }
                            aria-label={`Plan for ${s.name}`}
                            className="min-h-[34px] rounded-lg border border-line bg-surface px-2 text-xs font-semibold capitalize text-ink"
                          >
                            <option value="trial">Free Trial</option>
                            <option value="starter">Starter</option>
                            <option value="growth">Growth</option>
                            <option value="pro">Pro</option>
                          </select>
                          <select
                            value={s.billingCycle}
                            onChange={(e) =>
                              handleUpdateStore(
                                s.slug,
                                { billingCycle: e.target.value },
                                `Updated ${s.name} billing to ${e.target.value}.`
                              )
                            }
                            aria-label={`Billing for ${s.name}`}
                            className="min-h-[34px] rounded-lg border border-line bg-surface px-2 text-xs text-muted"
                          >
                            <option value="yearly">Yearly</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-muted">
                        <p className="font-semibold text-ink">
                          {s.customerCount} customers · {s.totalStamps} stamps
                        </p>
                        <p>
                          {s.redemptionCount} redemptions · {s.rewardCount} rewards
                        </p>
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateStore(
                              s.slug,
                              { status: isSuspended ? 'active' : 'suspended' },
                              `${s.name} is now ${isSuspended ? 'active' : 'suspended'}.`
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                            isSuspended
                              ? 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
                              : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <Ban className="h-3 w-3" />
                              Suspended
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Active
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link to={appUrl} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="ghost">
                              App
                              <ExternalLink className="h-3 w-3" />
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingStore(s)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleImpersonate(s.slug)}
                          >
                            Manage
                          </Button>
                          {s.slug !== 'teapost' &&
                            (confirmDeleteSlug === s.slug ? (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteStore(s.slug)}
                              >
                                Confirm
                              </Button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSlug(s.slug)}
                                aria-label={`Delete ${s.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-red-500/15 hover:text-danger transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-muted">
                      No matching restaurants found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        ) : (
          <section className="rounded-3xl border border-line bg-card p-6 shadow-soft">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  All Loyalty Users Across Platform ({filteredUsers.length})
                </h2>
                <p className="text-xs text-muted">
                  Search any customer by name, phone number, or restaurant across the entire network.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search name, phone, store..."
                    className="min-h-[40px] w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>

                <select
                  value={userStoreFilter}
                  onChange={(e) => setUserStoreFilter(e.target.value)}
                  aria-label="Filter users by restaurant"
                  className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink"
                >
                  <option value="all">All Restaurants</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                    <th className="py-3 pr-4 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Restaurant</th>
                    <th className="py-3 px-3 font-semibold">Current Card</th>
                    <th className="py-3 px-3 font-semibold">Activity</th>
                    <th className="py-3 px-3 font-semibold">Joined</th>
                    <th className="py-3 pl-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredUsers.map((c) => (
                    <tr key={c.id} className="hover:bg-surface/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-ink">{c.name}</p>
                        <p className="text-xs font-mono text-muted">{c.phone}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="text-xs font-semibold text-ink">{c.storeName}</p>
                        <p className="text-xs text-muted">
                          <code className="font-mono text-ink/80">{c.storeCode}</code> · /s/{c.storeSlug}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-xs">
                        <p className="font-semibold text-ink">
                          {c.stamps} / {c.totalSlots} stamps
                        </p>
                        <p className="text-muted">Card #{c.cardCycle || 1}</p>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-muted">
                        <p className="font-semibold text-ink">
                          {c.visits} visits · {c.totalStampsEarned} total stamps
                        </p>
                        <p>
                          {c.cardsCompleted || 0} cards done · {c.redemptionCount || 0} rewards
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-muted">
                        {c.joinedAt
                          ? new Date(c.joinedAt).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {confirmDeleteCustomerId === c.id ? (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => handleDeleteCustomer(c.id, c.name)}
                            >
                              Confirm
                            </Button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCustomerId(c.id)}
                              aria-label={`Delete user ${c.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-red-500/15 hover:text-danger transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-muted">
                        No matching users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <EditStoreModal
        key={editingStore?.slug || 'closed'}
        store={editingStore}
        onClose={() => setEditingStore(null)}
        onSave={handleSaveStoreDetails}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
