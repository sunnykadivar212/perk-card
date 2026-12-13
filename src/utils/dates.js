/**
 * Date utilities for reward expiry and activity formatting.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseLocalDateEnd(dateStr) {
  if (!dateStr) return null;
  if (dateStr.includes('T')) return new Date(dateStr);
  return new Date(`${dateStr}T23:59:59`);
}

function parseLocalDateStart(dateStr) {
  if (!dateStr) return null;
  if (dateStr.includes('T')) return new Date(dateStr);
  return new Date(`${dateStr}T00:00:00`);
}

export function isRewardExpired(expiryDateStr, now = new Date()) {
  const end = parseLocalDateEnd(expiryDateStr);
  if (!end || Number.isNaN(end.getTime())) return false;
  return end.getTime() < now.getTime();
}

export function formatShortDate(dateStr) {
  const d = parseLocalDateStart(dateStr);
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function formatFullDate(dateStr) {
  const d = parseLocalDateStart(dateStr);
  if (!d || Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
}

export function formatTimestamp(isoStr) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const day = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 || 12;
  return `${day}, ${h12}:${mins} ${ampm}`;
}

export function isSameDay(isoStr, refDate = new Date()) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}
