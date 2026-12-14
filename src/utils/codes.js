const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generate a 6-character one-time redemption code without ambiguous chars (0/O/1/I).
 */
export function generateRedeemCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const idx = Math.floor(Math.random() * ALPHABET.length);
    code += ALPHABET[idx];
  }
  return code;
}

/**
 * Generate a short-lived single-use counter check-in code (e.g. CHK-4K9P).
 */
export function generateCounterCode() {
  return `CHK-${generateRedeemCode(4)}`;
}

export function normalizePhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function formatPhoneDisplay(phone = '') {
  const raw = String(phone).trim();
  if (!raw) return '';
  const digits = normalizePhone(raw);
  if (digits.length === 10 && !raw.startsWith('+')) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return raw;
}

export function normalizeStoreCode(code = '') {
  return String(code).trim().toUpperCase();
}

/**
 * Parse QR text or manual code into a structured intent.
 */
export function parseQrPayload(raw = '') {
  const text = String(raw || '').trim();
  if (!text) return { type: 'unknown', value: '' };

  const upper = text.toUpperCase();

  if (upper.startsWith('STAMPCART-PASS:')) {
    return {
      type: 'member_pass',
      value: text.slice('STAMPCART-PASS:'.length).trim(),
    };
  }

  if (upper.startsWith('STAMPCART-REDEEM:')) {
    return {
      type: 'redeem_code',
      value: upper.slice('STAMPCART-REDEEM:'.length).trim(),
    };
  }

  if (upper.startsWith('STAMPCART-CHECKIN:')) {
    return {
      type: 'counter_code',
      value: upper.slice('STAMPCART-CHECKIN:'.length).trim(),
    };
  }

  if (upper.startsWith('STAMPCART:')) {
    return {
      type: 'store_code',
      value: upper.slice('STAMPCART:'.length).trim(),
    };
  }

  // Handle full URLs like https://domain.com/s/my-store/app/scan?code=MYSTOR-101
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      const slugMatch = url.pathname.match(/^\/s\/([^/]+)/);
      const targetSlug = slugMatch
        ? decodeURIComponent(slugMatch[1])
        : url.pathname.startsWith('/app')
          ? 'teapost'
          : null;
      const paramCode =
        url.searchParams.get('code') ||
        url.searchParams.get('store') ||
        url.searchParams.get('checkin');
      if (paramCode) {
        return {
          type: 'counter_code',
          value: paramCode.trim().toUpperCase(),
          storeSlug: targetSlug,
        };
      }
    } catch {
      // Fall through to plain text
    }
  }

  if (upper.startsWith('CHK-')) {
    return { type: 'counter_code', value: upper };
  }

  return { type: 'plain', value: upper };
}
