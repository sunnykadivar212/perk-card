import { AlertCircle, ArrowRight, CheckCircle2, QrCode, ScanLine } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ScreenHeader } from '../components/layout/ScreenHeader';
import { ManualCodeInput } from '../components/scan/ManualCodeInput';
import { MemberPassCard } from '../components/scan/MemberPassCard';
import { Scanner } from '../components/scan/Scanner';
import { Button } from '../components/ui/Button';
import { Tabs } from '../components/ui/Tabs';
import { useLoyalty } from '../hooks/useLoyalty';

export default function Scan({ onNavigate, onToast }) {
  const { business, customer, claimCounterCheckin, storeSlug } = useLoyalty();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath =
    storeSlug && storeSlug !== 'teapost'
      ? `/s/${encodeURIComponent(storeSlug)}`
      : '';

  const searchParams = new URLSearchParams(location.search);
  const initialTab = searchParams.get('tab') === 'pass' ? 'pass' : 'scan';

  const [mode, setMode] = useState(initialTab);
  const [lastResult, setLastResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const processedQueryRef = useRef(false);

  const handleCode = useCallback(
    async (rawCode) => {
      const result = await claimCounterCheckin(rawCode);
      if (!result.ok) {
        setScanError(result.message);
        setLastResult(null);
        onToast?.(result.message, 'error');
        return result;
      }

      setScanError('');
      setLastResult(result);
      onToast?.(result.message);
      return result;
    },
    [claimCounterCheckin, onToast]
  );

  // Auto-claim if customer arrived by scanning a printed store QR URL (?code=... or ?store=...)
  useEffect(() => {
    if (processedQueryRef.current) return undefined;
    const params = new URLSearchParams(location.search);
    const qrCodeParam =
      params.get('code') || params.get('store') || params.get('checkin');
    if (!qrCodeParam) return undefined;

    processedQueryRef.current = true;
    const timer = window.setTimeout(() => {
      handleCode(qrCodeParam);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.search, handleCode]);

  const goToStamps = () => {
    if (onNavigate) onNavigate('stamps');
    else navigate(`${basePath}/app/stamps`);
  };

  return (
    <div className="flex flex-1 flex-col">
      <ScreenHeader
        business={business}
        stamps={customer?.stamps ?? 0}
        cardCycle={customer?.cardCycle || 1}
        subtitle="Check In & Earn"
      />

      <div className="px-4 -mt-3.5 relative z-10">
        <Tabs
          tabs={[
            { id: 'scan', label: 'Scan Counter QR' },
            { id: 'pass', label: 'My Member Pass' },
          ]}
          activeTab={mode}
          onChange={setMode}
          variant="segmented"
          layoutId="scan-mode-tab"
        />
      </div>

      <div className="flex-1 space-y-4 px-4 py-4">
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

        {mode === 'pass' ? (
          <MemberPassCard customer={customer} business={business} />
        ) : (
          <>
            <Scanner
              onScanSuccess={(text) => handleCode(text)}
              active={mode === 'scan'}
            />
            <ManualCodeInput onSubmitCode={handleCode} />
            <button
              type="button"
              onClick={() => setMode('pass')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-card py-3 text-xs font-semibold text-ink hover:border-accent/50 transition-colors"
            >
              <QrCode className="h-4 w-4 text-accent" />
              Prefer cashier to scan you? Show My Member Pass
              <ScanLine className="h-3.5 w-3.5 text-muted" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
