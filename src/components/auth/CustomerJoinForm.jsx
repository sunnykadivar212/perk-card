import { KeyRound, LogIn, Phone, User } from 'lucide-react';
import { useState } from 'react';
import { useLoyalty } from '../../hooks/useLoyalty';
import { Button } from '../ui/Button';

export function CustomerJoinForm({
  title = 'Load or Start Your Loyalty Card',
  subtitle = 'Enter your phone number to view your stamps or join for free.',
  submitLabel = 'Open My Stamp Card',
  variant = 'primary',
  compact = false,
  onSuccess,
  onError,
}) {
  const { otpRequired, requestCustomerOtp, loginOrRegisterCustomer } = useLoyalty();

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [otpStage, setOtpStage] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const sendOtp = async () => {
    const res = await requestCustomerOtp(phone);
    if (!res.ok) {
      setError(res.message || 'Could not send verification code.');
      onError?.(res.message);
      return false;
    }
    setOtpStage(true);
    setDevOtpHint(res.devOtp ? `Dev OTP: ${res.devOtp}` : '');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if ((otpRequired || otpStage) && !otp.trim()) {
        if (!otpStage) {
          await sendOtp();
        } else {
          setError('Enter the 6-digit verification code sent to your phone.');
        }
        return;
      }

      const res = await loginOrRegisterCustomer({
        phone,
        name,
        otp: otpStage || otpRequired ? otp.trim() : undefined,
      });

      if (!res.ok) {
        if (res.otpRequired && !otpStage) {
          await sendOtp();
          return;
        }
        setError(res.message || 'Could not verify phone number.');
        onError?.(res.message);
        return;
      }

      setPhone('');
      setName('');
      setOtp('');
      setOtpStage(false);
      setDevOtpHint('');
      onSuccess?.(res);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? 'rounded-3xl border border-accent/40 bg-brand-light/40 p-4 shadow-soft space-y-2.5'
          : 'rounded-3xl border border-line bg-card p-4 shadow-sm space-y-3'
      }
    >
      <div>
        <h2 className="font-display text-sm font-bold text-ink">{title}</h2>
        <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>
      </div>

      <div className={compact ? 'grid gap-2 sm:grid-cols-2' : 'space-y-3'}>
        <div>
          {!compact && (
            <label className="block text-xs font-medium text-muted mb-1">
              Phone Number
            </label>
          )}
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="tel"
              required
              disabled={otpStage}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              placeholder="+91 98765 43210"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          {!compact && (
            <label className="block text-xs font-medium text-muted mb-1">
              Your Name (optional)
            </label>
          )}
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              disabled={otpStage}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 text-sm text-ink focus:border-accent focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>
      </div>

      {otpStage && (
        <div className="space-y-1.5">
          {devOtpHint && (
            <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
              {devOtpHint}
            </p>
          )}
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter 6-digit OTP"
              className="min-h-[42px] w-full rounded-xl border border-line bg-surface pl-10 pr-3.5 font-mono text-sm tracking-widest text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                setOtpStage(false);
                setOtp('');
                setDevOtpHint('');
              }}
              className="text-muted hover:text-ink"
            >
              Change phone
            </button>
            <button
              type="button"
              onClick={() => sendOtp()}
              className="font-semibold text-accent hover:underline"
            >
              Resend OTP
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}

      <Button
        type="submit"
        size={compact ? 'sm' : 'md'}
        variant={variant}
        disabled={busy}
        className="w-full"
      >
        <LogIn className="h-4 w-4" />
        {busy
          ? otpStage
            ? 'Verifying...'
            : otpRequired
              ? 'Sending OTP...'
              : 'Loading...'
          : otpStage
            ? 'Verify OTP & Continue'
            : otpRequired
              ? 'Send Verification OTP'
              : submitLabel}
      </Button>
    </form>
  );
}
