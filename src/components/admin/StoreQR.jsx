import { Download, Printer, RefreshCw, ShieldCheck } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { isRewardExpired } from '../../utils/dates';
import { downloadStandeePng, printStandeePdf } from '../../utils/standeePoster';
import { Button } from '../ui/Button';

export function StoreQR({
  business,
  rewards = [],
  counterTokens = [],
  onGenerateCounterToken,
  onFeedback,
}) {
  const qrWrapRef = useRef(null);
  const [mode, setMode] = useState('standee'); // standee | live
  const [stampAmount, setStampAmount] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const activeLiveToken = useMemo(() => {
    return counterTokens.find(
      (t) => !t.used && new Date(t.expiresAt).getTime() > nowMs
    );
  }, [counterTokens, nowMs]);

  const basePath =
    business?.slug && business.slug !== 'teapost'
      ? `/s/${encodeURIComponent(business.slug)}`
      : '';
  const buildScanUrl = (code) =>
    typeof window !== 'undefined'
      ? `${window.location.origin}${basePath}/app/scan?code=${encodeURIComponent(code)}`
      : code;

  const standeeUrl = buildScanUrl(business.storeCode);

  const qrValue =
    mode === 'live' && activeLiveToken
      ? buildScanUrl(activeLiveToken.code)
      : standeeUrl;

  const handleDownloadPng = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const ok = downloadStandeePng({ sourceCanvas: canvas, business, rewards });
    if (ok) {
      onFeedback?.('Downloaded branded standee poster PNG!');
    }
  };

  const handlePrintPdf = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const ok = printStandeePdf({ sourceCanvas: canvas, business, rewards });
    if (!ok) {
      onFeedback?.('Pop-up blocked — allow pop-ups to print or save as PDF.', 'error');
    }
  };

  const activeMilestones = useMemo(
    () =>
      rewards
        .filter((r) => !isRewardExpired(r.expiry))
        .sort((a, b) => a.stampsRequired - b.stampsRequired)
        .slice(0, 2),
    [rewards]
  );

  return (
    <section className="rounded-3xl border border-line bg-card p-6 shadow-soft text-center">
      <div className="mb-3">
        <h2 className="font-display text-base font-bold text-ink">
          Restaurant QR Codes
        </h2>
        <p className="mt-0.5 text-[11px] text-muted">
          Print Table QR for self-scan, or show One-Time Bill QR after payment.
        </p>
      </div>

      <div className="flex items-center justify-center gap-1 rounded-xl bg-surface p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMode('standee')}
          className={`flex-1 rounded-lg py-1.5 transition-colors ${
            mode === 'standee'
              ? 'bg-card text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          Printable Table QR
        </button>
        <button
          type="button"
          onClick={() => setMode('live')}
          className={`flex-1 rounded-lg py-1.5 transition-colors ${
            mode === 'live'
              ? 'bg-card text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          One-Time Bill QR
        </button>
      </div>

      {mode === 'live' ? (
        <div className="mt-4 space-y-3">
          <div className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Single-Use · Anti-Cheat
          </div>
          <p className="text-xs text-muted">
            Generate a one-time code for the customer to scan or type after paying. Expires in 5 mins.
          </p>

          {activeLiveToken ? (
            <>
              <div className="mx-auto inline-flex rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
                <QRCodeCanvas
                  value={qrValue}
                  size={148}
                  level="M"
                  includeMargin
                  fgColor="#1B1B1F"
                />
              </div>
              <div className="rounded-2xl bg-surface py-2.5 px-3 border border-line">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                  One-Time Code (+{activeLiveToken.count} stamp{activeLiveToken.count > 1 ? 's' : ''})
                </p>
                <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-accent">
                  {activeLiveToken.code}
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 py-8 px-4 text-xs text-muted">
              No active counter code right now. Pick stamps and generate one below.
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStampAmount(n)}
                className={`min-h-[36px] min-w-[44px] rounded-xl border text-xs font-bold ${
                  stampAmount === n
                    ? 'border-brand bg-brand-light text-brand-fg'
                    : 'border-line bg-surface text-muted'
                }`}
              >
                +{n}
              </button>
            ))}
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                setNowMs(Date.now());
                const code = await onGenerateCounterToken?.(stampAmount, 5);
                if (code) {
                  onFeedback?.(`Counter code ${code} ready (+${stampAmount} stamp).`);
                }
              }}
              className="flex-1"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {activeLiveToken ? 'New Code' : 'Generate Code'}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <div className="rounded-2xl border border-line bg-surface/70 p-4 space-y-3">
            <div>
              <span className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#111612]">
                Standee Poster Preview
              </span>
              <h2 className="mt-2 font-display text-base font-bold text-ink">
                {business.name}
              </h2>
              {business.address && (
                <p className="text-[11px] text-muted">{business.address}</p>
              )}
              <p className="mt-1 text-xs font-medium text-ink/85">
                Scan to collect stamps &amp; earn rewards
              </p>
            </div>

            <div
              ref={qrWrapRef}
              className="mx-auto inline-flex rounded-2xl border-2 border-accent/60 bg-white p-3.5 shadow-sm"
            >
              <QRCodeCanvas
                value={standeeUrl}
                size={168}
                level="H"
                includeMargin
                fgColor="#1B1B1F"
              />
            </div>

            <div className="rounded-xl border border-line bg-card px-3 py-2 text-[11px]">
              <p className="text-muted">
                Store Code:{' '}
                <code className="font-mono font-bold text-accent">
                  {business.storeCode}
                </code>
                {' · '}
                {business.totalSlots} Stamps
              </p>
              {activeMilestones.length > 0 && (
                <p className="mt-1 font-semibold text-brand-fg">
                  {activeMilestones
                    .map((r) => `${r.stampsRequired} Stamps → ${r.label}`)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={handleDownloadPng} className="w-full text-xs">
              <Download className="h-4 w-4" />
              Save PNG
            </Button>
            <Button variant="secondary" onClick={handlePrintPdf} className="w-full text-xs">
              <Printer className="h-4 w-4" />
              Print / PDF
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Includes store name, code, rules &amp; rewards ({business.selfScanCooldownMinutes || 0}m cooldown).
          </p>
        </div>
      )}
    </section>
  );
}
