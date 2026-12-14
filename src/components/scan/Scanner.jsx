import { Camera, CameraOff, RefreshCw } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../ui/Button';

export function Scanner({ onScanSuccess, active = true, businessName = 'store' }) {
  const elementId = `qr-reader-${useId().replace(/:/g, '')}`;
  const scannerRef = useRef(null);
  const [status, setStatus] = useState('idle'); // idle | starting | scanning | error
  const [errorMsg, setErrorMsg] = useState('');

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (instance) {
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        await instance.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
  };

  const startScanner = async () => {
    if (!active) return;
    setStatus('starting');
    setErrorMsg('');

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stopScanner();

      const html5QrCode = new Html5Qrcode(elementId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 200, height: 200 } },
        (decodedText) => {
          stopScanner();
          setStatus('idle');
          onScanSuccess?.(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );

      setStatus('scanning');
    } catch (err) {
      const message = String(err?.message || err || '');
      if (
        message.toLowerCase().includes('permission') ||
        message.toLowerCase().includes('notallowed')
      ) {
        setErrorMsg(
          'Camera permission was denied. No worries — enter the store code below instead.'
        );
      } else {
        setErrorMsg(
          'No camera detected or camera unavailable on this device. Use the store code box below to add a stamp.'
        );
      }
      setStatus('error');
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  return (
    <div className="rounded-3xl border border-line bg-card p-4 shadow-sm">
      <div className="relative overflow-hidden rounded-2xl bg-[#0B0F0C] text-white">
        <div
          id={elementId}
          className={`w-full ${status === 'scanning' ? 'min-h-[230px]' : 'h-0 overflow-hidden'}`}
        />

        {status !== 'scanning' && (
          <div className="flex min-h-[210px] flex-col items-center justify-center p-5 text-center">
            {status === 'error' ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-amber-300">
                  <CameraOff className="h-6 w-6" />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-stone-200">
                  {errorMsg}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={startScanner}
                  className="mt-3 bg-white/10 border-white/20 text-white hover:bg-white/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Camera
                </Button>
              </>
            ) : (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white shadow-lg">
                  <Camera className="h-7 w-7" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-white">
                  Scan Counter QR Code
                </p>
                <p className="mt-1 text-xs text-stone-300 max-w-[230px]">
                  Point your camera at the {businessName} QR standee at checkout.
                </p>
                <Button
                  size="sm"
                  onClick={startScanner}
                  disabled={status === 'starting'}
                  className="mt-4"
                >
                  {status === 'starting' ? 'Opening Camera...' : 'Open Camera Scanner'}
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {status === 'scanning' && (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs font-medium text-success">
            Camera active — align QR inside the box
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              stopScanner();
              setStatus('idle');
            }}
          >
            Stop
          </Button>
        </div>
      )}
    </div>
  );
}
