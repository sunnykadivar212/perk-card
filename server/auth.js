import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const PLAN_LIMITS = {
  trial: {
    name: 'Free Trial',
    monthly: 0,
    yearly: 0,
    maxRewards: 1,
    maxCustomers: 100,
    maxLocations: 1,
    allowCsvExport: false,
  },
  starter: {
    name: 'Starter',
    monthly: 19,
    yearly: 15,
    maxRewards: 5,
    maxCustomers: 1000,
    maxLocations: 1,
    allowCsvExport: false,
  },
  growth: {
    name: 'Growth',
    monthly: 39,
    yearly: 31,
    maxRewards: Infinity,
    maxCustomers: Infinity,
    maxLocations: 1,
    allowCsvExport: true,
  },
  pro: {
    name: 'Pro',
    monthly: 79,
    yearly: 63,
    maxRewards: Infinity,
    maxCustomers: Infinity,
    maxLocations: 5,
    allowCsvExport: true,
  },
};

export const SUPERADMIN_CONFIG = {
  email: (process.env.SUPERADMIN_EMAIL || 'admin@perkcard.demo').toLowerCase(),
  password: process.env.SUPERADMIN_PASSWORD || 'superadmin123',
};

export function hashSecret(secret) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(String(secret), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  try {
    const derived = scryptSync(String(secret), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionToken() {
  return randomBytes(32).toString('hex');
}
