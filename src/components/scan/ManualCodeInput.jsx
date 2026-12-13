import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';

export function ManualCodeInput({ onSubmitCode }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError('Please enter the counter or store code.');
      return;
    }
    setError('');
    const result = await onSubmitCode?.(cleaned);
    if (result && result.ok === false) {
      setError(result.message || 'Code did not match. Please ask the cashier.');
    } else if (result === false) {
      setError('Code did not match. Please ask the cashier.');
    } else {
      setCode('');
    }
  };

  return (
    <div className="rounded-3xl border border-line bg-card p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-light text-brand-fg">
          <KeyRound className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-display text-sm font-bold text-ink">
            Enter Counter Code
          </h3>
          <p className="text-[11px] text-muted">
            Type the check-in code shown on the cashier&apos;s screen (e.g. CHK-4K9P).
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
        <input
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (error) setError('');
          }}
          placeholder="e.g. CHK-4K9P"
          aria-label="Enter counter code"
          className="min-h-[44px] w-full rounded-xl border border-line bg-surface px-3.5 text-sm font-mono uppercase tracking-wider text-ink placeholder:normal-case placeholder:tracking-normal placeholder:font-sans focus:border-accent focus:outline-none"
        />
        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full">
          Claim Stamp
        </Button>
      </form>
    </div>
  );
}
