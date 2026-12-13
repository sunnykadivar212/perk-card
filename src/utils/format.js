import { BRAND } from '../config/brand';

export function ordinal(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1:
      return `${num}st`;
    case 2:
      return `${num}nd`;
    case 3:
      return `${num}rd`;
    default:
      return `${num}th`;
  }
}

export function formatCurrency(amount, currency = BRAND.currency) {
  const value = Number(amount);
  if (Number.isNaN(value)) return `${currency}0`;
  return `${currency}${value.toLocaleString('en-IN')}`;
}
