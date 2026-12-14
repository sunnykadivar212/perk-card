import { KeyRound, Save, Store } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export function EditStoreModal({ store, onClose, onSave }) {
  const [name, setName] = useState(store?.name || '');
  const [shortName, setShortName] = useState(store?.shortName || '');
  const [address, setAddress] = useState(store?.address || '');
  const [storeCode, setStoreCode] = useState(store?.storeCode || '');
  const [totalSlots, setTotalSlots] = useState(store?.totalSlots ?? 15);
  const [amountPerStamp, setAmountPerStamp] = useState(store?.amountPerStamp ?? 200);
  const [selfScanCooldownMinutes, setSelfScanCooldownMinutes] = useState(
    store?.selfScanCooldownMinutes ?? 60
  );
  const [ownerName, setOwnerName] = useState(store?.ownerName || '');
  const [ownerEmail, setOwnerEmail] = useState(store?.ownerEmail || '');
  const [newPassword, setNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        shortName: shortName.trim(),
        address: address.trim(),
        storeCode: storeCode.trim().toUpperCase(),
        totalSlots: Number(totalSlots) || 15,
        amountPerStamp: Math.max(0, Number(amountPerStamp) || 0),
        selfScanCooldownMinutes: Math.max(0, Number(selfScanCooldownMinutes) || 0),
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim().toLowerCase(),
      };
      if (newPassword) payload.newPassword = newPassword;
      if (newPin.trim()) payload.newPin = newPin.trim();

      await onSave(store.slug, payload);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not update store.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(store)}
      onClose={onClose}
      title={store ? `Edit ${store.name}` : 'Edit Store'}
      maxWidth="max-w-xl"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
      >
        <div className="rounded-2xl border border-line bg-surface/60 p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
            <Store className="h-3.5 w-3.5 text-brand-fg" />
            Store Details &amp; Stamp Rules
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Store Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Short Name
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Store QR Code
              </label>
              <input
                type="text"
                required
                value={storeCode}
                onChange={(e) => setStoreCode(e.target.value.toUpperCase())}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm uppercase text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Stamps / Card (4–30)
              </label>
              <input
                type="number"
                min={4}
                max={30}
                value={totalSlots}
                onChange={(e) => setTotalSlots(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                ₹ per Stamp
              </label>
              <input
                type="number"
                min={0}
                value={amountPerStamp}
                onChange={(e) => setAmountPerStamp(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                QR Cooldown (mins)
              </label>
              <input
                type="number"
                min={0}
                value={selfScanCooldownMinutes}
                onChange={(e) => setSelfScanCooldownMinutes(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface/60 p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
            <KeyRound className="h-3.5 w-3.5 text-accent" />
            Owner Account &amp; Credential Reset
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Owner Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Owner Email
              </label>
              <input
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Reset Owner Password
              </label>
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Reset Staff PIN
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Leave blank to keep current"
                className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-3 font-mono text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Store Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
