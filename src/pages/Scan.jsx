import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CustomerJoinForm } from '../components/auth/CustomerJoinForm';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { ManualCodeInput } from '../components/scan/ManualCodeInput';
import { Scanner } from '../components/scan/Scanner';
import { Button } from '../components/ui/Button';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Scan({ onNavigate, onToast }) {
  const {
    business,
    customer,
    claimCounterCheckin,
    storeSlug,
    storeReady,
  } = useLoyalty();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const [lastResult, setLastResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [pendingCode, setPendingCode] = useState('');
  const processedSearchRef = useRef('');

  const goToStamps = useCallback(() => {
    if (onNavigate) onNavigate('stamps');
    else navigate(`${basePath}/app/stamps`, { replace: true });
  }, [onNavigate, navigate, basePath]);

  const handleCode = useCallback(
    async (rawCode, customerIdOverride = null) => {
      const result = await claimCounterCheckin(rawCode, customerIdOverride);
      if (result.redirectTo) {
        setScanError('');
        setPendingCode('');
        navigate(result.redirectTo);
        return result;
      }

      if (result.needsCustomer) {
        setPendingCode(result.pendingCode || String(rawCode || ''));
        setScanError('');
        setLastResult(null);
        return result;
      }

      if (!result.ok) {
        setScanError(result.message);
        setLastResult(null);
        onToast?.(result.message, 'error');
        return result;
      }

      setPendingCode('');
      setScanError('');
      setLastResult(result);
      onToast?.(result.message);
      goToStamps();
      return result;
    },
    [claimCounterCheckin, navigate, onToast, goToStamps]
  );

  // Auto-claim if customer arrived by scanning a printed store QR URL (?code=... or ?store=...)
  // Wait for storeReady so we never validate a restaurant's code against the initial default store.
  useEffect(() => {
    if (!storeReady) return undefined;
    const params = new URLSearchParams(location.search);
    const qrCodeParam =
      params.get('code') || params.get('store') || params.get('checkin');
    if (!qrCodeParam) return undefined;

    const key = `${storeSlug}|${location.search}`;
    if (processedSearchRef.current === key) return undefined;
    processedSearchRef.current = key;

    const timer = window.setTimeout(() => {
      handleCode(qrCodeParam);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storeReady, storeSlug, location.search, handleCode]);

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={customer?.stamps ?? 0}
        cardCycle={customer?.cardCycle || 1}
        subtitle="Scan Store QR"
      />

      <div className="flex-1 space-y-4 px-4 py-4">
        <div className="rounded-2xl border border-line bg-card/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-muted">
          <strong className="text-ink">Collect stamps:</strong> Point your camera at {business.name}&apos;s Table QR or Cashier&apos;s Bill QR, or enter their store/bill code below.
        </div>

        {pendingCode && (
          <CustomerJoinForm
            title={`Join ${business.name} to collect your stamp`}
            subtitle={`Verify your phone number to save code ${pendingCode} to your card.`}
            submitLabel="Join & Collect Stamp"
            onSuccess={async (joinRes) => {
              await handleCode(pendingCode, joinRes.customerId || null);
            }}
            onError={(msg) => msg && setScanError(msg)}
          />
        )}

        {lastResult && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-emerald-200"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <p className="text-xs font-bold">
                  {lastResult.rolledOver ? 'New card started!' : 'Stamp collected!'}
                </p>
                <p className="text-[11px] text-emerald-200/80">
                  Now at {lastResult.stamps} of {lastResult.total} stamps.
                </p>
              </div>
            </div>
            <Button size="sm" onClick={goToStamps} className="shrink-0 text-xs">
              View Card
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {scanError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-red-500/30 bg-red-500/15 p-3.5 text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-danger" />
            <p className="text-xs leading-relaxed">{scanError}</p>
          </div>
        )}

        <Scanner
          onScanSuccess={(text) => handleCode(text)}
          active
          businessName={business.shortName || business.name}
        />
        <ManualCodeInput storeCode={business.storeCode} onSubmitCode={handleCode} />
      </div>
    </div>
  );
}
