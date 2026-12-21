import {
  ArrowLeft,
  Building2,
  ExternalLink,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AddStampPanel } from '../components/admin/AddStampPanel';
import { AddStoreModal } from '../components/admin/AddStoreModal';
import { BusinessSettings } from '../components/admin/BusinessSettings';
import { CustomerTable } from '../components/admin/CustomerTable';
import { PinGate } from '../components/admin/PinGate';
import { RewardEditor } from '../components/admin/RewardEditor';
import { StatsRow } from '../components/admin/StatsRow';
import { StoreQR } from '../components/admin/StoreQR';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { Toast } from '../components/ui/Toast';
import { BRAND } from '../config/brand';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Admin() {
  const navigate = useNavigate();
  const {
    storeSlug,
    storeNotFound,
    backendOnline,
    demoMode,
    isStaff,
    isOwner,
    ownedStores,
    maxLocations,
    locationsUsed,
    business,
    rewards,
    customers,
    redemptions,
    counterTokens,
    lastStampAction,
    loginWithPin,
    loginAsOwner,
    logoutStaff,
    createOwnerStore,
    addStampForPhone,
    undoLastStamp,
    startNewCard,
    generateCounterToken,
    verifyRedeemCode,
    addReward,
    updateReward,
    removeReward,
    updateBusinessSettings,
    addMenuItem,
    removeMenuItem,
    changePlan,
    payAndActivatePlan,
    getStorePayments,
    downloadCsv,
    resetDemo,
  } = useLoyalty();

  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const [adminTab, setAdminTab] = useState('pos');
  const [posPhoneState, setPosPhoneState] = useState({ slug: storeSlug, value: null });
  const posPhone =
    posPhoneState.slug === storeSlug && posPhoneState.value !== null
      ? posPhoneState.value
      : customers[0]?.phone || '+91 98765 43210';
  const setPosPhone = useCallback(
    (nextPhone) => setPosPhoneState({ slug: storeSlug, value: nextPhone }),
    [storeSlug]
  );
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const goToStoreAdmin = useCallback(
    (targetSlug) => {
      if (!targetSlug || targetSlug === 'teapost') {
        navigate('/admin');
      } else {
        navigate(`/s/${encodeURIComponent(targetSlug)}/admin`);
      }
    },
    [navigate]
  );

  const showToast = useCallback((message, type = 'success') => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, type });
    timerRef.current = window.setTimeout(
      () => setToast(null),
      type === 'error' ? 5000 : 2800
    );
  }, []);

  if (storeNotFound) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center p-4 text-center">
        <div className="max-w-md rounded-3xl border border-line bg-card p-8 shadow-soft">
          <h1 className="font-display text-xl font-bold text-ink">
            Store not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            No store was found for &ldquo;{storeSlug}&rdquo;.
          </p>
          <Link to="/" className="mt-5 inline-block">
            <Button>Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <PinGate
        businessName={business.name}
        storeSlug={storeSlug}
        demoMode={demoMode}
        onPinLogin={loginWithPin}
        onOwnerLogin={loginAsOwner}
      />
    );
  }

  const handleExportCsv = async () => {
    try {
      await downloadCsv();
      showToast('Exported customers CSV!');
    } catch (err) {
      showToast(err.message || 'CSV export failed.', 'error');
    }
  };

  const tabs = isOwner
    ? [
        { id: 'pos', label: 'Counter POS' },
        { id: 'customers', label: `Customers (${customers.length})` },
        { id: 'setup', label: 'Rewards & Setup' },
      ]
    : [
        { id: 'pos', label: 'Counter POS' },
        { id: 'customers', label: `Customers (${customers.length})` },
      ];

  const effectiveTab = !isOwner && adminTab === 'setup' ? 'pos' : adminTab;

  return (
    <div className="min-h-screen bg-bg">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={business.logo}
              alt={business.name}
              className="h-10 w-10 rounded-full border border-line"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-base font-bold text-ink sm:text-lg">
                  {business.name} Dashboard
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isOwner
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-brand-light text-brand-fg'
                  }`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {isOwner ? 'Owner' : 'Cashier'}
                </span>
                {business.plan && (
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold uppercase text-muted">
                    {business.plan}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">
                Store Code: <code className="font-mono font-semibold text-ink">{business.storeCode}</code>
                {' · '}
                {backendOnline ? 'SQLite + Live Sync' : 'Local Browser Mode'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && backendOnline && (
              <>
                {ownedStores.length > 1 && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 py-1">
                    <Building2 className="h-3.5 w-3.5 text-accent shrink-0" />
                    <select
                      value={storeSlug}
                      onChange={(e) => goToStoreAdmin(e.target.value)}
                      aria-label="Switch restaurant or café"
                      className="bg-transparent text-xs font-semibold text-ink focus:outline-none max-w-[160px]"
                    >
                      {ownedStores.map((s) => (
                        <option key={s.slug} value={s.slug} className="bg-card text-ink">
                          {s.name} ({s.storeCode})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setAddStoreOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Store
                </Button>
              </>
            )}
            <Link to="/">
              <Button size="sm" variant="ghost">
                <ArrowLeft className="h-4 w-4" />
                Site
              </Button>
            </Link>
            <Link
              to={`${basePath}/app/stamps`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline">
                Open Customer App
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
            {isOwner && storeSlug === 'teapost' && (
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await resetDemo();
                  showToast('Demo state reset.');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={logoutStaff}>
              <LogOut className="h-4 w-4" />
              {isOwner ? 'Sign Out' : 'Lock'}
            </Button>
          </div>
        </div>
      </header>

      <main key={storeSlug} className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <StatsRow customers={customers} redemptions={redemptions} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-full max-w-md">
            <Tabs
              tabs={tabs}
              activeTab={effectiveTab}
              onChange={setAdminTab}
              variant="segmented"
              layoutId="admin-section-tab"
            />
          </div>

          {!isOwner && (
            <button
              type="button"
              onClick={logoutStaff}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-muted hover:text-accent transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
              Switch to Owner login for Rewards &amp; Settings
            </button>
          )}
        </div>

        {effectiveTab === 'pos' && (
          <div className="space-y-6">
            <AddStampPanel
              business={business}
              customers={customers}
              phone={posPhone}
              onPhoneChange={setPosPhone}
              redemptions={redemptions}
              lastStampAction={lastStampAction}
              onAddStampForPhone={addStampForPhone}
              onUndoLastStamp={undoLastStamp}
              onVerifyCode={verifyRedeemCode}
              onFeedback={showToast}
            />

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <CustomerTable
                  customers={customers}
                  totalSlots={business.totalSlots}
                  onExportCsv={isOwner && backendOnline ? handleExportCsv : undefined}
                  onQuickStamp={async (cust) => {
                    const res = await addStampForPhone({ phone: cust.phone, count: 1 });
                    if (res?.ok === false) {
                      showToast(res.message, 'error');
                    } else {
                      showToast(`Added +1 stamp for ${cust.name}`);
                    }
                  }}
                  onDeductStamp={async (cust) => {
                    await undoLastStamp(cust.id);
                    showToast(`Removed 1 stamp for ${cust.name}`);
                  }}
                  onStartNewCard={async (cust) => {
                    await startNewCard(cust.id);
                    showToast(`Started new card for ${cust.name}`);
                  }}
                  onSelectForPos={(cust) => {
                    setPosPhone(cust.phone);
                    showToast(`Selected ${cust.name} in Counter POS`);
                  }}
                />
              </div>
              <StoreQR
                business={business}
                rewards={rewards}
                counterTokens={counterTokens}
                onGenerateCounterToken={generateCounterToken}
                onFeedback={showToast}
              />
            </div>
          </div>
        )}

        {effectiveTab === 'customers' && (
          <CustomerTable
            customers={customers}
            totalSlots={business.totalSlots}
            onExportCsv={isOwner && backendOnline ? handleExportCsv : undefined}
            onQuickStamp={async (cust) => {
              const res = await addStampForPhone({ phone: cust.phone, count: 1 });
              if (res?.ok === false) {
                showToast(res.message, 'error');
              } else {
                showToast(`Added +1 stamp for ${cust.name}`);
              }
            }}
            onDeductStamp={async (cust) => {
              await undoLastStamp(cust.id);
              showToast(`Removed 1 stamp for ${cust.name}`);
            }}
            onStartNewCard={async (cust) => {
              await startNewCard(cust.id);
              showToast(`Started new card for ${cust.name}`);
            }}
            onSelectForPos={(cust) => {
              setPosPhone(cust.phone);
              setAdminTab('pos');
              showToast(`Loaded ${cust.name} in Counter POS`);
            }}
          />
        )}

        {effectiveTab === 'setup' && isOwner && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <RewardEditor
                  business={business}
                  rewards={rewards}
                  totalSlots={business.totalSlots}
                  onAddReward={addReward}
                  onUpdateReward={updateReward}
                  onRemoveReward={removeReward}
                  onFeedback={showToast}
                />
              </div>
              <StoreQR
                business={business}
                rewards={rewards}
                counterTokens={counterTokens}
                onGenerateCounterToken={generateCounterToken}
                onFeedback={showToast}
              />
            </div>

            <BusinessSettings
              business={business}
              onUpdateBusiness={updateBusinessSettings}
              onAddMenuItem={addMenuItem}
              onRemoveMenuItem={removeMenuItem}
              onChangePlan={backendOnline ? changePlan : undefined}
              onFetchPayments={backendOnline ? getStorePayments : undefined}
              onFeedback={showToast}
            />
          </div>
        )}

        <footer className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-3 text-xs text-muted">
          <ShieldAlert className="h-4 w-4 text-accent shrink-0" />
          <span>
            {backendOnline
              ? `Connected to SQLite backend (${BRAND.productName} Server). Customer phones and POS tablets sync live via SSE.`
              : 'Running in offline browser mode. Start the backend server with npm run dev for multi-device sync.'}
          </span>
        </footer>
      </main>

      {isOwner && (
        <AddStoreModal
          open={addStoreOpen}
          locationsUsed={locationsUsed}
          maxLocations={maxLocations}
          onUpgradeToPro={() =>
            payAndActivatePlan({ plan: 'pro', billingCycle: business.billingCycle || 'yearly' })
          }
          onCreateStore={createOwnerStore}
          onClose={(created) => {
            setAddStoreOpen(false);
            if (created?.storeSlug) {
              showToast(`Created "${created.state?.business?.name || created.storeSlug}"!`);
              goToStoreAdmin(created.storeSlug);
            }
          }}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
