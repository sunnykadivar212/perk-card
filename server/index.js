import './env.js';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { SEED_BUSINESS, SEED_CUSTOMERS } from '../src/data/seed.js';
import {
  createSessionToken,
  getPlanChargeInPaise,
  hashSecret,
  PLAN_LIMITS,
  SUPERADMIN_CONFIG,
  verifySecret,
} from './auth.js';
import {
  createCustomerOtp,
  createCustomerSession,
  createPasswordResetToken,
  createPaymentRecord,
  createStoreWithDefaults,
  db,
  ensureOwnerRecord,
  getActivePasswordResetTokens,
  getAllCustomersOverview,
  getAllStoresOverview,
  getCustomerSessionByToken,
  getCustomerWallet,
  getOwnerByEmail,
  getOwnerById,
  getOwnerStoresOverview,
  getPaymentByOrderId,
  getStoreBySlug,
  getStorePayments,
  getStoreState,
  initDatabase,
  markPasswordResetUsed,
  markPaymentPaid,
  resetDemoStore,
  verifyAndConsumeCustomerOtp,
} from './db.js';
import { ROOT_DIR } from './env.js';
import {
  isEmailConfigured,
  isOtpRequired,
  sendCustomerOtpSms,
  sendPasswordResetEmail,
} from './notify.js';

const DIST_DIR = join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 3001);

function getRazorpayConfig() {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = String(process.env.RAZORPAY_WEBHOOK_SECRET || keySecret).trim();
  return {
    keyId,
    keySecret,
    webhookSecret,
    configured: Boolean(keyId && keySecret),
  };
}

function isDemoMode() {
  const raw = String(process.env.DEMO_MODE || '').trim().toLowerCase();
  if (raw === 'false' || raw === '0') return false;
  if (raw === 'true' || raw === '1') return true;
  return process.env.NODE_ENV !== 'production';
}

const rateBuckets = new Map();
function enforceRateLimit(req, bucketName, maxAttempts = 25, windowMs = 60000) {
  const ip =
    String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > maxAttempts) {
    throw Object.assign(
      new Error('Too many requests. Please wait a minute and try again.'),
      { status: 429 }
    );
  }
}

initDatabase();

// SSE clients grouped by storeSlug
const sseClients = new Map();

function broadcastStoreUpdate(slug, reason = 'update') {
  const clients = sseClients.get(slug);
  if (!clients || clients.size === 0) return;
  const payload = `event: store-update\ndata: ${JSON.stringify({
    slug,
    reason,
    at: new Date().toISOString(),
  })}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode(len = 6) {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

function normalizePhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function formatPhoneDisplay(phone = '') {
  const raw = String(phone).trim();
  if (!raw) return '';
  const digits = normalizePhone(raw);
  if (digits.length === 10 && !raw.startsWith('+')) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return raw;
}

function isRewardExpired(expiry) {
  if (!expiry) return false;
  const end = expiry.includes('T')
    ? new Date(expiry)
    : new Date(`${expiry}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end.getTime() < Date.now();
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Customer-Token',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function readBody(req) {
  const raw = (await readRawBody(req)).trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('Invalid JSON payload'), { status: 400 });
  }
}

function getSession(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT s.token, s.store_id AS storeId, s.owner_id AS ownerId, s.role, s.email, s.expires_at AS expiresAt,
              st.slug AS storeSlug, st.owner_id AS storeOwnerId, st.owner_email AS storeOwnerEmail
       FROM sessions s
       JOIN stores st ON st.id = s.store_id
       WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return row;
}

function storeBelongsToOwnerSession(store, session) {
  if (!store || !session || session.role !== 'owner') return false;
  if (session.ownerId && store.owner_id && store.owner_id === session.ownerId) {
    return true;
  }
  if (
    session.email &&
    store.owner_email &&
    store.owner_email.toLowerCase() === session.email.toLowerCase()
  ) {
    return true;
  }
  return false;
}

function requireStaff(req, slug, ownerOnly = false) {
  const session = getSession(req);
  if (!session) {
    throw Object.assign(new Error('Staff authentication required.'), { status: 401 });
  }
  if (session.role === 'owner') {
    const targetStore = getStoreBySlug(slug);
    if (!storeBelongsToOwnerSession(targetStore, session)) {
      throw Object.assign(new Error('Staff authentication required.'), { status: 401 });
    }
    return session;
  }
  if (ownerOnly) {
    throw Object.assign(
      new Error('Owner login required for this action.'),
      { status: 403 }
    );
  }
  if (session.storeSlug !== slug) {
    throw Object.assign(new Error('Staff authentication required.'), { status: 401 });
  }
  return session;
}

function requireOwner(req) {
  const session = getSession(req);
  if (!session) {
    throw Object.assign(new Error('Owner authentication required.'), { status: 401 });
  }
  if (session.role !== 'owner') {
    throw Object.assign(new Error('Owner login required for this action.'), { status: 403 });
  }
  const owner =
    getOwnerById(session.ownerId) || getOwnerByEmail(session.email);
  if (!owner) {
    throw Object.assign(new Error('Owner account not found.'), { status: 401 });
  }
  return { session, owner };
}

function getSuperAdminSession(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  const row = db
    .prepare('SELECT token, email, expires_at AS expiresAt FROM superadmin_sessions WHERE token = ?')
    .get(token);
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() < Date.now()) {
    db.prepare('DELETE FROM superadmin_sessions WHERE token = ?').run(token);
    return null;
  }
  return row;
}

function requireSuperAdmin(req) {
  const session = getSuperAdminSession(req);
  if (!session) {
    throw Object.assign(new Error('Super Admin authentication required.'), { status: 401 });
  }
  return session;
}

function getCustomerSession(req, storeId) {
  const raw = req.headers['x-customer-token'];
  const token = typeof raw === 'string' ? raw.trim() : '';
  if (!token) return null;
  const session = getCustomerSessionByToken(token);
  if (!session) return null;
  if (storeId && session.storeId !== storeId) return null;
  return session;
}

function getScopedStoreState(req, store, customerIdOverride = null) {
  const staffSession = getSession(req);
  if (
    staffSession &&
    (staffSession.role === 'owner'
      ? storeBelongsToOwnerSession(store, staffSession)
      : staffSession.storeSlug === store.slug)
  ) {
    return getStoreState(store.slug, { scope: 'staff', demoMode: isDemoMode() });
  }
  if (customerIdOverride) {
    return getStoreState(store.slug, {
      scope: 'customer',
      customerId: customerIdOverride,
      demoMode: isDemoMode(),
    });
  }
  const custSession = getCustomerSession(req, store.id);
  if (custSession) {
    return getStoreState(store.slug, {
      scope: 'customer',
      customerId: custSession.customerId,
      demoMode: isDemoMode(),
    });
  }
  return getStoreState(store.slug, { scope: 'public', demoMode: isDemoMode() });
}

function requireCustomerOrStaff(req, store, customerId) {
  const staffSession = getSession(req);
  if (
    staffSession &&
    (staffSession.role === 'owner'
      ? storeBelongsToOwnerSession(store, staffSession)
      : staffSession.storeSlug === store.slug)
  ) {
    return { type: 'staff', session: staffSession };
  }
  const custSession = getCustomerSession(req, store.id);
  if (custSession && (!customerId || custSession.customerId === customerId)) {
    return { type: 'customer', session: custSession };
  }
  if (
    isDemoMode() &&
    store.slug === SEED_BUSINESS.id &&
    (!customerId || customerId === SEED_CUSTOMERS[0]?.id)
  ) {
    return { type: 'demo', session: null };
  }
  throw Object.assign(new Error('Customer authentication required.'), { status: 401 });
}

function activatePaidPlanForPayment(payment, razorpayPaymentId) {
  if (payment.status !== 'paid') {
    markPaymentPaid(payment.id, razorpayPaymentId);

    const storeRow = db
      .prepare('SELECT id, slug, owner_id, owner_email FROM stores WHERE id = ?')
      .get(payment.store_id);
    if (!storeRow) return;

    if (payment.plan === 'pro') {
      const ownerId = payment.owner_id || storeRow.owner_id || '';
      const ownerEmail = (storeRow.owner_email || '').toLowerCase();
      db.prepare(
        `UPDATE stores SET plan = 'pro', billing_cycle = ?
         WHERE (? != '' AND owner_id = ?) OR LOWER(owner_email) = ?`
      ).run(payment.billing_cycle, ownerId, ownerId, ownerEmail);
      const ownerOverview = getOwnerStoresOverview({ ownerId, ownerEmail });
      for (const s of ownerOverview.stores) {
        broadcastStoreUpdate(s.slug, 'plan-updated');
      }
    } else {
      db.prepare('UPDATE stores SET plan = ?, billing_cycle = ? WHERE id = ?').run(
        payment.plan,
        payment.billing_cycle,
        storeRow.id
      );
      broadcastStoreUpdate(storeRow.slug, 'plan-updated');
    }
  }
}

function assertStoreActive(store) {
  if (store?.status === 'suspended') {
    throw Object.assign(
      new Error('This store is currently suspended. Contact platform support.'),
      { status: 403 }
    );
  }
}

function applyStampsToDbCustomer(store, customer, stampCount, note, extraFields = {}) {
  const maxSlots = store.total_slots || 15;
  const prevCycle = customer.card_cycle || 1;
  const prevCompleted = customer.cards_completed || 0;
  const isAlreadyFull = customer.stamps >= maxSlots;

  const nextCycle = isAlreadyFull ? prevCycle + 1 : prevCycle;
  const nextCompleted = isAlreadyFull ? prevCompleted + 1 : prevCompleted;
  const baseStamps = isAlreadyFull ? 0 : customer.stamps;
  const nextStamps = Math.min(maxSlots, baseStamps + stampCount);
  const added = isAlreadyFull ? nextStamps : nextStamps - customer.stamps;

  const now = new Date().toISOString();
  const historyId = `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const finalNote = isAlreadyFull
    ? `${note} · Completed Card #${prevCycle}, started Card #${nextCycle}`
    : note;

  const snapshot = {
    customerId: customer.id,
    customerName: customer.name,
    countAdded: added,
    prevStamps: customer.stamps,
    prevVisits: customer.visits || 0,
    prevTotalStampsEarned: customer.total_stamps_earned ?? customer.stamps,
    prevCardCycle: prevCycle,
    prevCardsCompleted: prevCompleted,
    prevLastSelfScanAt: customer.last_self_scan_at || null,
    historyEntryId: historyId,
    createdAt: now,
  };

  db.prepare(
    `UPDATE customers
     SET stamps = ?,
         visits = visits + 1,
         total_stamps_earned = total_stamps_earned + ?,
         card_cycle = ?,
         cards_completed = ?,
         last_self_scan_at = COALESCE(?, last_self_scan_at)
     WHERE id = ?`
  ).run(
    nextStamps,
    added,
    nextCycle,
    nextCompleted,
    extraFields.lastSelfScanAt || null,
    customer.id
  );

  db.prepare(
    `INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
     VALUES (?, ?, ?, ?, 'stamp', ?, ?)`
  ).run(historyId, store.id, customer.id, now, added, finalNote);

  db.prepare(
    `INSERT OR REPLACE INTO last_stamp_actions (store_id, snapshot_json) VALUES (?, ?)`
  ).run(store.id, JSON.stringify(snapshot));

  return { nextStamps, nextCycle, rolledOver: isAlreadyFull, added };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  if (!existsSync(DIST_DIR)) {
    res.writeHead(404);
    res.end('Frontend build not found. Run npm run build or use Vite dev server.');
    return;
  }

  let filePath = join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(DIST_DIR, 'index.html');
  }

  const ext = extname(filePath);
  const isAsset = pathname.startsWith('/assets/');
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  res.end(readFileSync(filePath));
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Customer-Token',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (!pathname.startsWith('/api/')) {
    serveStatic(req, res, pathname);
    return;
  }

  try {
    // Health & Public App Config
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, time: new Date().toISOString() });
    }

    if (req.method === 'GET' && pathname === '/api/config') {
      return sendJson(res, 200, {
        ok: true,
        demoMode: isDemoMode(),
        otpRequired: isOtpRequired(),
        emailConfigured: isEmailConfigured(),
        razorpayConfigured: getRazorpayConfig().configured,
      });
    }

    // Auth: Signup (Create new store + owner account)
    if (req.method === 'POST' && pathname === '/api/auth/signup') {
      const body = await readBody(req);
      const businessName = String(body.businessName || '').trim();
      const ownerName = String(body.ownerName || '').trim() || 'Owner';
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const pin = String(body.pin || '1234').trim();
      const requestedPlan = PLAN_LIMITS[body.plan] ? body.plan : 'growth';
      const billingCycle = body.billingCycle === 'monthly' ? 'monthly' : 'yearly';
      const address = String(body.address || '').trim();

      if (!businessName || !email || password.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Enter business name, valid email, and password (min 6 chars).',
        });
      }

      const existingOwner =
        getOwnerByEmail(email) ||
        db.prepare('SELECT id FROM stores WHERE LOWER(owner_email) = ?').get(email);
      if (existingOwner) {
        return sendJson(res, 409, {
          ok: false,
          message:
            'An account with this email already exists. Sign in to add another restaurant or café from your dashboard.',
        });
      }

      const { configured: razorpayConfigured } = getRazorpayConfig();
      const initialPlan =
        razorpayConfigured && requestedPlan !== 'trial' ? 'trial' : requestedPlan;

      const owner = ensureOwnerRecord({
        email,
        name: ownerName,
        passwordHash: hashSecret(password),
      });

      const createdStore = createStoreWithDefaults({
        owner,
        businessName,
        address,
        totalSlots: body.totalSlots,
        amountPerStamp: body.amountPerStamp,
        pinHash: hashSecret(pin),
        plan: initialPlan,
        billingCycle,
        theme: body.theme,
      });

      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      db.prepare(
        'INSERT INTO sessions (token, store_id, owner_id, role, email, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(token, createdStore.id, owner.id, 'owner', email, expiresAt);

      const overview = getOwnerStoresOverview({
        ownerId: owner.id,
        ownerEmail: owner.email,
      });

      return sendJson(res, 201, {
        ok: true,
        token,
        role: 'owner',
        storeSlug: createdStore.slug,
        storeCode: createdStore.store_code,
        email: owner.email,
        ownerName: owner.name,
        requiresPayment: razorpayConfigured && requestedPlan !== 'trial',
        intendedPlan: requestedPlan,
        billingCycle,
        ...overview,
        state: getStoreState(createdStore.slug),
      });
    }

    // Auth: Owner login
    if (req.method === 'POST' && pathname === '/api/auth/owner-login') {
      enforceRateLimit(req, 'owner-login', 20, 60000);
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const storeSlug = body.storeSlug ? String(body.storeSlug).trim() : null;

      const owner = getOwnerByEmail(email);
      let candidateStores = [];

      if (storeSlug) {
        const matched = db
          .prepare(
            "SELECT * FROM stores WHERE slug = ? AND (LOWER(owner_email) = ? OR (? != '' AND owner_id = ?))"
          )
          .get(storeSlug, email, owner?.id || '', owner?.id || '');
        if (matched) candidateStores = [matched];
      } else {
        candidateStores = db
          .prepare(
            `SELECT * FROM stores
             WHERE (? != '' AND owner_id = ?) OR LOWER(owner_email) = ?
             ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, created_at ASC`
          )
          .all(owner?.id || '', owner?.id || '', email);
      }

      const primaryStore = candidateStores[0] || null;
      const passwordHash = owner?.password_hash || primaryStore?.owner_password_hash;

      if (!primaryStore || !verifySecret(password, passwordHash)) {
        return sendJson(res, 401, {
          ok: false,
          message: 'Invalid owner email or password.',
        });
      }
      assertStoreActive(primaryStore);

      const resolvedOwner =
        owner ||
        ensureOwnerRecord({
          email: primaryStore.owner_email,
          name: primaryStore.owner_name,
          passwordHash: primaryStore.owner_password_hash,
          createdAt: primaryStore.created_at,
        });

      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      db.prepare(
        'INSERT INTO sessions (token, store_id, owner_id, role, email, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(token, primaryStore.id, resolvedOwner.id, 'owner', resolvedOwner.email, expiresAt);

      const overview = getOwnerStoresOverview({
        ownerId: resolvedOwner.id,
        ownerEmail: resolvedOwner.email,
      });

      return sendJson(res, 200, {
        ok: true,
        token,
        role: 'owner',
        storeSlug: primaryStore.slug,
        businessName: primaryStore.name,
        email: resolvedOwner.email,
        ownerName: resolvedOwner.name,
        ...overview,
      });
    }

    // Auth: Staff PIN login (Cashier role)
    if (req.method === 'POST' && pathname === '/api/auth/pin-login') {
      enforceRateLimit(req, 'pin-login', 20, 60000);
      const body = await readBody(req);
      const pin = String(body.pin || '').trim();
      const storeSlug = body.storeSlug ? String(body.storeSlug).trim() : null;
      const storeCode = body.storeCode
        ? String(body.storeCode).trim().toUpperCase()
        : null;

      let store = null;
      if (storeSlug) {
        store = getStoreBySlug(storeSlug);
      } else if (storeCode) {
        store = db.prepare('SELECT * FROM stores WHERE store_code = ?').get(storeCode);
      } else {
        store = getStoreBySlug(SEED_BUSINESS.id);
      }

      if (!store || !verifySecret(pin, store.staff_pin_hash)) {
        return sendJson(res, 401, {
          ok: false,
          message: 'Invalid Store Code or Staff PIN.',
        });
      }
      assertStoreActive(store);

      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      db.prepare(
        'INSERT INTO sessions (token, store_id, role, email, expires_at) VALUES (?, ?, ?, ?, ?)'
      ).run(token, store.id, 'cashier', null, expiresAt);

      return sendJson(res, 200, {
        ok: true,
        token,
        role: 'cashier',
        storeSlug: store.slug,
        businessName: store.name,
      });
    }

    // Auth: Session check
    if (req.method === 'GET' && pathname === '/api/auth/me') {
      const session = getSession(req);
      if (!session) return sendJson(res, 401, { ok: false });
      if (session.role === 'owner') {
        const overview = getOwnerStoresOverview({
          ownerId: session.ownerId,
          ownerEmail: session.email,
        });
        return sendJson(res, 200, {
          ok: true,
          role: 'owner',
          storeSlug: session.storeSlug,
          email: session.email,
          ...overview,
        });
      }
      return sendJson(res, 200, {
        ok: true,
        role: session.role,
        storeSlug: session.storeSlug,
        email: session.email,
      });
    }

    // Auth: Forgot & Reset Password (Owner)
    if (req.method === 'POST' && pathname === '/api/auth/forgot-password') {
      enforceRateLimit(req, 'forgot-password', 10, 60000);
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { ok: false, message: 'Enter a valid owner email.' });
      }
      const owner = getOwnerByEmail(email);
      let devResetCode;
      if (owner) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        createPasswordResetToken({
          ownerId: owner.id,
          email: owner.email,
          codeHash: hashSecret(code),
          ttlMinutes: 15,
        });
        await sendPasswordResetEmail({ email: owner.email, code });
        if (isDemoMode()) {
          devResetCode = code;
        }
      }
      return sendJson(res, 200, {
        ok: true,
        message: 'If an owner account exists for that email, a 6-digit reset code has been generated.',
        ...(devResetCode ? { devResetCode } : {}),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/reset-password') {
      enforceRateLimit(req, 'reset-password', 15, 60000);
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const code = String(body.code || '').trim();
      const newPassword = String(body.newPassword || '');
      if (!email || !code || newPassword.length < 6) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Enter email, 6-digit reset code, and new password (min 6 chars).',
        });
      }

      const owner = getOwnerByEmail(email);
      const tokens = owner ? getActivePasswordResetTokens(email) : [];
      const matched = tokens.find(
        (t) =>
          new Date(t.expires_at).getTime() > Date.now() &&
          verifySecret(code, t.code_hash)
      );
      if (!owner || !matched) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Invalid or expired reset code.',
        });
      }

      const nextHash = hashSecret(newPassword);
      db.prepare('UPDATE owners SET password_hash = ? WHERE id = ?').run(nextHash, owner.id);
      db.prepare(
        'UPDATE stores SET owner_password_hash = ? WHERE owner_id = ? OR LOWER(owner_email) = ?'
      ).run(nextHash, owner.id, owner.email.toLowerCase());
      markPasswordResetUsed(matched.id);
      db.prepare('DELETE FROM sessions WHERE owner_id = ?').run(owner.id);

      return sendJson(res, 200, {
        ok: true,
        message: 'Password updated! You can now sign in with your new password.',
      });
    }

    // Auth: Logout
    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      if (token) {
        db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
      }
      return sendJson(res, 200, { ok: true });
    }

    // OWNER MULTI-STORE ROUTES
    if (req.method === 'GET' && pathname === '/api/owner/stores') {
      const { owner } = requireOwner(req);
      return sendJson(res, 200, {
        ok: true,
        ...getOwnerStoresOverview({ ownerId: owner.id, ownerEmail: owner.email }),
      });
    }

    if (req.method === 'POST' && pathname === '/api/owner/stores') {
      const { owner } = requireOwner(req);
      const body = await readBody(req);
      const businessName = String(body.businessName || '').trim();
      const shortName = String(body.shortName || '').trim();
      const address = String(body.address || '').trim();
      const pin = String(body.pin || '1234').trim();

      if (!businessName) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Restaurant or café name is required.',
        });
      }
      if (pin.length < 4 || pin.length > 8) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Staff PIN must be 4–8 characters.',
        });
      }

      let overview = getOwnerStoresOverview({
        ownerId: owner.id,
        ownerEmail: owner.email,
      });

      const { configured: razorpayConfigured } = getRazorpayConfig();
      if (
        !razorpayConfigured &&
        body.upgradeToPro === true &&
        overview.maxLocations < PLAN_LIMITS.pro.maxLocations
      ) {
        db.prepare(
          `UPDATE stores SET plan = 'pro'
           WHERE (? != '' AND owner_id = ?) OR LOWER(owner_email) = ?`
        ).run(owner.id, owner.id, owner.email.toLowerCase());
        for (const s of overview.stores) {
          broadcastStoreUpdate(s.slug, 'plan-updated');
        }
        overview = getOwnerStoresOverview({
          ownerId: owner.id,
          ownerEmail: owner.email,
        });
      }

      if (overview.locationsUsed >= overview.maxLocations) {
        const canUpgrade = overview.maxLocations < PLAN_LIMITS.pro.maxLocations;
        return sendJson(res, 403, {
          ok: false,
          upgradeRequired: canUpgrade,
          message: canUpgrade
            ? 'Your current plan allows 1 location. Upgrade to Pro to manage up to 5 restaurants & cafés.'
            : `You have reached the ${PLAN_LIMITS.pro.name} plan limit of ${overview.maxLocations} locations.`,
        });
      }

      const inheritedPlan =
        overview.highestPlan === 'pro' ? 'pro' : overview.stores[0]?.plan || 'pro';
      const inheritedBilling = overview.stores[0]?.billingCycle || 'yearly';

      const createdStore = createStoreWithDefaults({
        owner,
        businessName,
        shortName,
        address,
        totalSlots: body.totalSlots ?? 10,
        amountPerStamp: body.amountPerStamp ?? 200,
        pinHash: hashSecret(pin),
        plan: inheritedPlan,
        billingCycle: inheritedBilling,
        theme: body.theme,
      });

      const updatedOverview = getOwnerStoresOverview({
        ownerId: owner.id,
        ownerEmail: owner.email,
      });

      return sendJson(res, 201, {
        ok: true,
        storeSlug: createdStore.slug,
        storeCode: createdStore.store_code,
        ...updatedOverview,
        state: getStoreState(createdStore.slug),
      });
    }

    // RAZORPAY BILLING ROUTES
    if (req.method === 'POST' && pathname === '/api/billing/create-order') {
      const { session, owner } = requireOwner(req);
      const { keyId, keySecret, configured } = getRazorpayConfig();
      if (!configured) {
        return sendJson(res, 503, {
          ok: false,
          message: 'Razorpay is not configured on the server.',
        });
      }

      const body = await readBody(req);
      const targetSlug = String(body.storeSlug || session.storeSlug || '').trim();
      const targetStore = getStoreBySlug(targetSlug);
      if (!targetStore || !storeBelongsToOwnerSession(targetStore, session)) {
        return sendJson(res, 404, { ok: false, message: 'Store not found for owner.' });
      }

      const plan = PLAN_LIMITS[body.plan] ? body.plan : null;
      if (!plan || plan === 'trial') {
        return sendJson(res, 400, {
          ok: false,
          message: 'Select a paid plan (starter, growth, or pro).',
        });
      }
      const billingCycle = body.billingCycle === 'monthly' ? 'monthly' : 'yearly';
      const amountPaise = getPlanChargeInPaise(plan, billingCycle);
      if (amountPaise <= 0) {
        return sendJson(res, 400, { ok: false, message: 'Invalid plan amount.' });
      }

      const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `rcpt_${targetStore.slug.slice(0, 14)}_${Date.now()}`,
          notes: {
            storeSlug: targetStore.slug,
            ownerId: owner.id,
            plan,
            billingCycle,
          },
        }),
      });
      const rzpData = await rzpRes.json().catch(() => ({}));
      if (!rzpRes.ok || !rzpData?.id) {
        return sendJson(res, 502, {
          ok: false,
          message: rzpData?.error?.description || 'Could not create Razorpay order.',
        });
      }

      createPaymentRecord({
        storeId: targetStore.id,
        ownerId: owner.id,
        plan,
        billingCycle,
        amountPaise: rzpData.amount,
        currency: rzpData.currency || 'INR',
        razorpayOrderId: rzpData.id,
      });

      return sendJson(res, 201, {
        ok: true,
        keyId,
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency || 'INR',
        plan,
        billingCycle,
        storeSlug: targetStore.slug,
        storeName: targetStore.name,
        ownerName: owner.name,
        ownerEmail: owner.email,
      });
    }

    if (req.method === 'POST' && pathname === '/api/billing/verify') {
      const { session, owner } = requireOwner(req);
      const { keySecret, configured } = getRazorpayConfig();
      if (!configured) {
        return sendJson(res, 503, {
          ok: false,
          message: 'Razorpay is not configured on the server.',
        });
      }

      const body = await readBody(req);
      const orderId = String(body.razorpay_order_id || '').trim();
      const paymentId = String(body.razorpay_payment_id || '').trim();
      const signature = String(body.razorpay_signature || '').trim();
      const targetSlug = String(body.storeSlug || session.storeSlug || '').trim();

      if (!orderId || !paymentId || !signature) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Missing Razorpay payment verification fields.',
        });
      }

      const payment = getPaymentByOrderId(orderId);
      const targetStore = getStoreBySlug(targetSlug);
      if (
        !payment ||
        !targetStore ||
        payment.store_id !== targetStore.id ||
        !storeBelongsToOwnerSession(targetStore, session)
      ) {
        return sendJson(res, 404, {
          ok: false,
          message: 'Order not found for this store.',
        });
      }

      const expectedSig = createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const expectedBuf = Buffer.from(expectedSig, 'hex');
      const actualBuf = Buffer.from(signature, 'hex');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Invalid Razorpay payment signature.',
        });
      }

      activatePaidPlanForPayment(payment, paymentId);

      const overview = getOwnerStoresOverview({
        ownerId: owner.id,
        ownerEmail: owner.email,
      });

      return sendJson(res, 200, {
        ok: true,
        message: `Payment verified! Activated ${PLAN_LIMITS[payment.plan]?.name || payment.plan} plan.`,
        plan: payment.plan,
        billingCycle: payment.billing_cycle,
        paymentId,
        ...overview,
        state: getStoreState(targetStore.slug, { scope: 'staff', demoMode: isDemoMode() }),
      });
    }

    // Razorpay Webhook (server-to-server payment confirmation)
    if (req.method === 'POST' && pathname === '/api/webhooks/razorpay') {
      const { webhookSecret, configured } = getRazorpayConfig();
      if (!configured || !webhookSecret) {
        return sendJson(res, 503, { ok: false, message: 'Razorpay webhook not configured.' });
      }
      const rawPayload = await readRawBody(req);
      const signature = String(req.headers['x-razorpay-signature'] || '').trim();
      if (!signature) {
        return sendJson(res, 400, { ok: false, message: 'Missing Razorpay webhook signature.' });
      }
      const expectedSig = createHmac('sha256', webhookSecret)
        .update(rawPayload)
        .digest('hex');
      const expectedBuf = Buffer.from(expectedSig, 'hex');
      const actualBuf = Buffer.from(signature, 'hex');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        return sendJson(res, 400, { ok: false, message: 'Invalid webhook signature.' });
      }

      const event = JSON.parse(rawPayload || '{}');
      if (event.event === 'payment.captured' || event.event === 'order.paid') {
        const payEntity = event.payload?.payment?.entity;
        const orderEntity = event.payload?.order?.entity;
        const orderId = payEntity?.order_id || orderEntity?.id;
        const paymentId = payEntity?.id || `webhook_${Date.now()}`;
        if (orderId) {
          const payment = getPaymentByOrderId(orderId);
          if (payment) {
            activatePaidPlanForPayment(payment, paymentId);
          }
        }
      }
      return sendJson(res, 200, { ok: true });
    }

    // SUPER ADMIN ROUTES
    if (req.method === 'POST' && pathname === '/api/superadmin/login') {
      enforceRateLimit(req, 'superadmin-login', 15, 60000);
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (
        email !== SUPERADMIN_CONFIG.email ||
        password !== SUPERADMIN_CONFIG.password
      ) {
        return sendJson(res, 401, {
          ok: false,
          message: 'Invalid Super Admin email or password.',
        });
      }
      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
      db.prepare(
        'INSERT INTO superadmin_sessions (token, email, expires_at) VALUES (?, ?, ?)'
      ).run(token, email, expiresAt);
      return sendJson(res, 200, {
        ok: true,
        token,
        role: 'superadmin',
        email,
      });
    }

    if (req.method === 'GET' && pathname === '/api/superadmin/me') {
      const session = getSuperAdminSession(req);
      if (!session) return sendJson(res, 401, { ok: false });
      return sendJson(res, 200, { ok: true, role: 'superadmin', email: session.email });
    }

    if (req.method === 'POST' && pathname === '/api/superadmin/logout') {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      if (token) {
        db.prepare('DELETE FROM superadmin_sessions WHERE token = ?').run(token);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && pathname === '/api/superadmin/stores') {
      requireSuperAdmin(req);
      return sendJson(res, 200, { ok: true, ...getAllStoresOverview() });
    }

    const superImpersonateMatch = pathname.match(
      /^\/api\/superadmin\/stores\/([^/]+)\/impersonate$/
    );
    if (req.method === 'POST' && superImpersonateMatch) {
      requireSuperAdmin(req);
      const targetSlug = decodeURIComponent(superImpersonateMatch[1]);
      const targetStore = getStoreBySlug(targetSlug);
      if (!targetStore) {
        return sendJson(res, 404, { ok: false, message: 'Store not found.' });
      }
      const token = createSessionToken();
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      db.prepare(
        'INSERT INTO sessions (token, store_id, owner_id, role, email, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        token,
        targetStore.id,
        targetStore.owner_id || null,
        'owner',
        targetStore.owner_email,
        expiresAt
      );
      const overview = getOwnerStoresOverview({
        ownerId: targetStore.owner_id,
        ownerEmail: targetStore.owner_email,
      });
      return sendJson(res, 200, {
        ok: true,
        token,
        role: 'owner',
        storeSlug: targetStore.slug,
        email: targetStore.owner_email,
        ...overview,
      });
    }

    const superStoreMatch = pathname.match(/^\/api\/superadmin\/stores\/([^/]+)$/);
    if (superStoreMatch) {
      requireSuperAdmin(req);
      const targetSlug = decodeURIComponent(superStoreMatch[1]);
      const targetStore = getStoreBySlug(targetSlug);
      if (!targetStore) {
        return sendJson(res, 404, { ok: false, message: 'Store not found.' });
      }

      if (req.method === 'PATCH') {
        const body = await readBody(req);
        const nextPlan = PLAN_LIMITS[body.plan] ? body.plan : targetStore.plan;
        const nextBilling =
          body.billingCycle === 'monthly' || body.billingCycle === 'yearly'
            ? body.billingCycle
            : targetStore.billing_cycle;
        const nextStatus =
          body.status === 'suspended' || body.status === 'active'
            ? body.status
            : targetStore.status || 'active';

        const nextName =
          body.name !== undefined ? String(body.name).trim() : targetStore.name;
        if (!nextName) {
          return sendJson(res, 400, { ok: false, message: 'Store name is required.' });
        }

        const nextShortName =
          body.shortName !== undefined
            ? String(body.shortName).trim() || nextName.slice(0, 18)
            : targetStore.short_name;

        const nextAddress =
          body.address !== undefined ? String(body.address).trim() : targetStore.address;

        const nextStoreCode =
          body.storeCode !== undefined
            ? String(body.storeCode).trim().toUpperCase()
            : targetStore.store_code;
        if (!nextStoreCode) {
          return sendJson(res, 400, { ok: false, message: 'Store code is required.' });
        }
        if (nextStoreCode !== targetStore.store_code) {
          const codeTaken = db
            .prepare('SELECT id FROM stores WHERE store_code = ? AND id != ?')
            .get(nextStoreCode, targetStore.id);
          if (codeTaken) {
            return sendJson(res, 409, {
              ok: false,
              message: `Store code "${nextStoreCode}" is already used by another store.`,
            });
          }
        }

        const nextOwnerName =
          body.ownerName !== undefined
            ? String(body.ownerName).trim() || 'Owner'
            : targetStore.owner_name;

        const nextOwnerEmail =
          body.ownerEmail !== undefined
            ? String(body.ownerEmail).trim().toLowerCase()
            : targetStore.owner_email;
        if (!nextOwnerEmail || !nextOwnerEmail.includes('@')) {
          return sendJson(res, 400, { ok: false, message: 'Valid owner email is required.' });
        }

        const nextSlots =
          body.totalSlots !== undefined
            ? Math.min(30, Math.max(4, Number(body.totalSlots) || 15))
            : targetStore.total_slots;
        const nextAmountPerStamp =
          body.amountPerStamp !== undefined
            ? Math.max(0, Number(body.amountPerStamp) || 0)
            : targetStore.amount_per_stamp;
        const nextCooldown =
          body.selfScanCooldownMinutes !== undefined
            ? Math.max(0, Number(body.selfScanCooldownMinutes) || 0)
            : targetStore.self_scan_cooldown_minutes;

        let nextPasswordHash = targetStore.owner_password_hash;
        const hasNewPassword =
          body.newPassword !== undefined && String(body.newPassword) !== '';
        if (hasNewPassword) {
          const pwd = String(body.newPassword);
          if (pwd.length < 6) {
            return sendJson(res, 400, {
              ok: false,
              message: 'New owner password must be at least 6 characters.',
            });
          }
          nextPasswordHash = hashSecret(pwd);
        }

        let nextPinHash = targetStore.staff_pin_hash;
        if (body.newPin !== undefined && String(body.newPin).trim() !== '') {
          const pin = String(body.newPin).trim();
          if (pin.length < 4 || pin.length > 8) {
            return sendJson(res, 400, {
              ok: false,
              message: 'New staff PIN must be 4–8 characters.',
            });
          }
          nextPinHash = hashSecret(pin);
        }

        // Resolve/sync owners record (supports assigning multiple stores to one owner email)
        let nextOwnerId = targetStore.owner_id;
        let resolvedOwnerName = nextOwnerName;
        if (nextOwnerEmail !== targetStore.owner_email.toLowerCase()) {
          const targetOwner = getOwnerByEmail(nextOwnerEmail);
          if (targetOwner) {
            nextOwnerId = targetOwner.id;
            if (!hasNewPassword) {
              nextPasswordHash = targetOwner.password_hash;
            }
            if (body.ownerName === undefined) {
              resolvedOwnerName = targetOwner.name;
            }
          } else {
            const oldOwnerStoreCount = targetStore.owner_id
              ? db
                  .prepare('SELECT COUNT(*) AS cnt FROM stores WHERE owner_id = ?')
                  .get(targetStore.owner_id)?.cnt || 0
              : 0;
            if (targetStore.owner_id && oldOwnerStoreCount <= 1) {
              db.prepare('UPDATE owners SET email = ?, name = ? WHERE id = ?').run(
                nextOwnerEmail,
                resolvedOwnerName,
                targetStore.owner_id
              );
              nextOwnerId = targetStore.owner_id;
            } else {
              const createdOwner = ensureOwnerRecord({
                email: nextOwnerEmail,
                name: resolvedOwnerName,
                passwordHash: nextPasswordHash,
              });
              nextOwnerId = createdOwner.id;
            }
          }
        }

        if (nextOwnerId && hasNewPassword) {
          db.prepare('UPDATE owners SET password_hash = ? WHERE id = ?').run(
            nextPasswordHash,
            nextOwnerId
          );
          db.prepare('UPDATE stores SET owner_password_hash = ? WHERE owner_id = ?').run(
            nextPasswordHash,
            nextOwnerId
          );
        } else if (nextOwnerId && body.ownerName !== undefined) {
          db.prepare('UPDATE owners SET name = ? WHERE id = ?').run(
            resolvedOwnerName,
            nextOwnerId
          );
        }

        db.prepare(
          `UPDATE stores
           SET name = ?, short_name = ?, address = ?, store_code = ?,
               total_slots = ?, amount_per_stamp = ?, self_scan_cooldown_minutes = ?,
               plan = ?, billing_cycle = ?, status = ?,
               owner_id = ?, owner_name = ?, owner_email = ?,
               owner_password_hash = ?, staff_pin_hash = ?
           WHERE id = ?`
        ).run(
          nextName,
          nextShortName,
          nextAddress,
          nextStoreCode,
          nextSlots,
          nextAmountPerStamp,
          nextCooldown,
          nextPlan,
          nextBilling,
          nextStatus,
          nextOwnerId,
          resolvedOwnerName,
          nextOwnerEmail,
          nextPasswordHash,
          nextPinHash,
          targetStore.id
        );

        broadcastStoreUpdate(targetSlug, 'superadmin-update');
        return sendJson(res, 200, { ok: true, ...getAllStoresOverview() });
      }

      if (req.method === 'DELETE') {
        if (targetStore.slug === SEED_BUSINESS.id) {
          return sendJson(res, 400, {
            ok: false,
            message: 'The primary Tea Post demo store cannot be deleted.',
          });
        }
        db.prepare('DELETE FROM stores WHERE id = ?').run(targetStore.id);
        if (targetStore.owner_id) {
          const remaining = db
            .prepare('SELECT COUNT(*) AS cnt FROM stores WHERE owner_id = ?')
            .get(targetStore.owner_id)?.cnt;
          if (!remaining) {
            db.prepare('DELETE FROM owners WHERE id = ?').run(targetStore.owner_id);
          }
        }
        return sendJson(res, 200, { ok: true, ...getAllStoresOverview() });
      }
    }

    if (req.method === 'GET' && pathname === '/api/superadmin/customers') {
      requireSuperAdmin(req);
      return sendJson(res, 200, { ok: true, customers: getAllCustomersOverview() });
    }

    const superCustomerMatch = pathname.match(/^\/api\/superadmin\/customers\/([^/]+)$/);
    if (req.method === 'DELETE' && superCustomerMatch) {
      requireSuperAdmin(req);
      const customerId = decodeURIComponent(superCustomerMatch[1]);
      const customerRow = db
        .prepare(
          `SELECT c.id, s.slug AS storeSlug
           FROM customers c
           JOIN stores s ON s.id = c.store_id
           WHERE c.id = ?`
        )
        .get(customerId);
      if (!customerRow) {
        return sendJson(res, 404, { ok: false, message: 'Customer not found.' });
      }
      db.prepare('DELETE FROM customers WHERE id = ?').run(customerRow.id);
      broadcastStoreUpdate(customerRow.storeSlug, 'superadmin-customer-deleted');
      return sendJson(res, 200, {
        ok: true,
        customers: getAllCustomersOverview(),
        ...getAllStoresOverview(),
      });
    }

    // Customer Multi-Store Wallet lookup (scoped by customer token, staff session, or demo fallback)
    if (req.method === 'GET' && pathname === '/api/wallet') {
      const custSession = getCustomerSession(req);
      if (custSession) {
        const cards = getCustomerWallet(custSession.phone || custSession.normalizedPhone);
        return sendJson(res, 200, { ok: true, cards });
      }
      const staffSession = getSession(req);
      const requestedPhone = url.searchParams.get('phone') || '';
      if (staffSession) {
        return sendJson(res, 200, { ok: true, cards: getCustomerWallet(requestedPhone) });
      }
      if (
        isDemoMode() &&
        normalizePhone(requestedPhone) &&
        normalizePhone(requestedPhone) === normalizePhone(SEED_CUSTOMERS[0]?.phone || '')
      ) {
        return sendJson(res, 200, { ok: true, cards: getCustomerWallet(requestedPhone) });
      }
      return sendJson(res, 401, { ok: false, message: 'Customer session required.', cards: [] });
    }

    // Store-scoped endpoints: /api/stores/:slug/...
    const storeMatch = pathname.match(/^\/api\/stores\/([^/]+)(\/.*)?$/);
    if (!storeMatch) {
      return sendJson(res, 404, { ok: false, message: 'Endpoint not found.' });
    }

    const slug = decodeURIComponent(storeMatch[1]);
    const subPath = storeMatch[2] || '';
    const store = getStoreBySlug(slug);
    if (!store) {
      return sendJson(res, 404, { ok: false, message: 'Store not found.' });
    }

    // SSE stream for real-time updates
    if (req.method === 'GET' && subPath === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ slug })}\n\n`);

      if (!sseClients.has(slug)) sseClients.set(slug, new Set());
      sseClients.get(slug).add(res);

      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
        }
      }, 25000);

      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.get(slug)?.delete(res);
      });
      return;
    }

    // Get store state (staff sees full store; customer sees own card; public sees branding/rewards/menu only)
    if (req.method === 'GET' && subPath === '/state') {
      return sendJson(res, 200, { ok: true, state: getScopedStoreState(req, store) });
    }

    // Customer OTP request
    if (req.method === 'POST' && subPath === '/customers/request-otp') {
      enforceRateLimit(req, 'customer-otp', 10, 60000);
      assertStoreActive(store);
      const body = await readBody(req);
      const cleanPhone = normalizePhone(body.phone);
      if (!cleanPhone || cleanPhone.length < 7) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Enter a valid phone number.',
        });
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      createCustomerOtp({
        storeId: store.id,
        normalizedPhone: cleanPhone,
        codeHash: hashSecret(code),
        ttlMinutes: 5,
      });
      await sendCustomerOtpSms({
        phone: formatPhoneDisplay(body.phone),
        code,
        storeName: store.name,
      });

      return sendJson(res, 200, {
        ok: true,
        otpSent: true,
        message: 'Verification code sent to your phone.',
        ...(isDemoMode() ? { devOtp: code } : {}),
      });
    }

    // Customer Sign-In / Join by Phone
    if (req.method === 'POST' && subPath === '/customers/login') {
      enforceRateLimit(req, 'customer-login', 30, 60000);
      const body = await readBody(req);
      const cleanPhone = normalizePhone(body.phone);
      if (!cleanPhone || cleanPhone.length < 7) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Enter a valid phone number.',
        });
      }

      if (isOtpRequired()) {
        const staffSession = getSession(req);
        const isStaffForStore =
          staffSession &&
          (staffSession.role === 'owner'
            ? storeBelongsToOwnerSession(store, staffSession)
            : staffSession.storeSlug === store.slug);
        const existingVerifiedToken = getCustomerSession(req);
        const samePhoneVerified =
          existingVerifiedToken &&
          existingVerifiedToken.normalizedPhone === cleanPhone;

        if (!isStaffForStore && !samePhoneVerified) {
          if (!body.otp) {
            return sendJson(res, 401, {
              ok: false,
              otpRequired: true,
              message: 'Phone verification OTP is required.',
            });
          }
          const check = verifyAndConsumeCustomerOtp({
            storeId: store.id,
            normalizedPhone: cleanPhone,
            code: body.otp,
          });
          if (!check.ok) {
            return sendJson(res, 401, {
              ok: false,
              otpRequired: true,
              message: check.message,
            });
          }
        }
      }

      const existing = db
        .prepare('SELECT * FROM customers WHERE store_id = ? AND normalized_phone = ?')
        .get(store.id, cleanPhone);

      if (existing) {
        const trimmedName = String(body.name || '').trim();
        if (trimmedName && existing.name.startsWith('Guest ')) {
          db.prepare('UPDATE customers SET name = ? WHERE id = ?').run(
            trimmedName,
            existing.id
          );
        }
        const customerToken = createSessionToken();
        createCustomerSession({
          token: customerToken,
          storeId: store.id,
          customerId: existing.id,
        });
        return sendJson(res, 200, {
          ok: true,
          isNew: false,
          customerId: existing.id,
          customerToken,
          state: getStoreState(slug, {
            scope: 'customer',
            customerId: existing.id,
            demoMode: isDemoMode(),
          }),
        });
      }

      const limits = PLAN_LIMITS[store.plan] || PLAN_LIMITS.starter;
      const countRow = db
        .prepare('SELECT COUNT(*) AS total FROM customers WHERE store_id = ?')
        .get(store.id);
      if (countRow.total >= limits.maxCustomers) {
        return sendJson(res, 403, {
          ok: false,
          message: `This store reached its ${limits.name} plan limit (${limits.maxCustomers} cards).`,
        });
      }

      const id = `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const now = new Date().toISOString();
      const displayName =
        String(body.name || '').trim() || `Member ${cleanPhone.slice(-4)}`;
      db.prepare(
        `INSERT INTO customers (
          id, store_id, name, phone, normalized_phone, stamps, visits,
          total_stamps_earned, card_cycle, cards_completed, last_self_scan_at, joined_at
        ) VALUES (?, ?, ?, ?, ?, 0, 0, 0, 1, 0, NULL, ?)`
      ).run(id, store.id, displayName, formatPhoneDisplay(body.phone), cleanPhone, now);

      const customerToken = createSessionToken();
      createCustomerSession({
        token: customerToken,
        storeId: store.id,
        customerId: id,
      });

      broadcastStoreUpdate(slug, 'customer-joined');
      return sendJson(res, 201, {
        ok: true,
        isNew: true,
        customerId: id,
        customerToken,
        state: getStoreState(slug, {
          scope: 'customer',
          customerId: id,
          demoMode: isDemoMode(),
        }),
      });
    }

    // Update customer profile
    const custPatchMatch = subPath.match(/^\/customers\/([^/]+)$/);
    if (req.method === 'PATCH' && custPatchMatch) {
      const customerId = decodeURIComponent(custPatchMatch[1]);
      requireCustomerOrStaff(req, store, customerId);
      const body = await readBody(req);
      const cust = db
        .prepare('SELECT * FROM customers WHERE id = ? AND store_id = ?')
        .get(customerId, store.id);
      if (!cust) return sendJson(res, 404, { ok: false, message: 'Customer not found.' });

      const nextName = String(body.name || '').trim() || cust.name;
      const nextPhone = String(body.phone || '').trim() || cust.phone;
      const nextNorm = normalizePhone(nextPhone) || cust.normalized_phone;

      db.prepare(
        'UPDATE customers SET name = ?, phone = ?, normalized_phone = ? WHERE id = ?'
      ).run(nextName, nextPhone, nextNorm, cust.id);

      broadcastStoreUpdate(slug, 'customer-updated');
      return sendJson(res, 200, {
        ok: true,
        state: getScopedStoreState(req, store, cust.id),
      });
    }

    // Customer Check-in via Counter Token or Store QR
    if (req.method === 'POST' && subPath === '/checkin') {
      enforceRateLimit(req, 'checkin', 30, 60000);
      assertStoreActive(store);
      const body = await readBody(req);
      requireCustomerOrStaff(req, store, body.customerId);
      const customer = db
        .prepare('SELECT * FROM customers WHERE id = ? AND store_id = ?')
        .get(body.customerId, store.id);
      if (!customer) {
        return sendJson(res, 404, { ok: false, message: 'Customer not found.' });
      }

      const raw = String(body.code || '').trim().toUpperCase();
      const clean = raw
        .replace(/^STAMPCART-CHECKIN:/, '')
        .replace(/^STAMPCART:/, '')
        .trim();

      const token = db
        .prepare('SELECT * FROM counter_tokens WHERE code = ? AND store_id = ?')
        .get(clean, store.id);

      if (token) {
        if (token.used) {
          return sendJson(res, 400, {
            ok: false,
            message: 'This counter code was already used. Ask the cashier for a fresh one.',
          });
        }
        if (new Date(token.expires_at).getTime() <= Date.now()) {
          return sendJson(res, 400, {
            ok: false,
            message: 'This counter code expired. Ask the cashier for a fresh one.',
          });
        }

        const now = new Date().toISOString();
        db.prepare(
          'UPDATE counter_tokens SET used = 1, used_at = ?, used_by_customer_id = ? WHERE code = ?'
        ).run(now, customer.id, token.code);

        const resStamp = applyStampsToDbCustomer(
          store,
          customer,
          token.count,
          `Verified counter code (${token.code})`
        );

        broadcastStoreUpdate(slug, 'stamp-added');
        return sendJson(res, 200, {
          ok: true,
          added: token.count,
          stamps: resStamp.nextStamps,
          total: store.total_slots,
          rolledOver: resStamp.rolledOver,
          message: resStamp.rolledOver
            ? `Previous card completed! Started new card at ${resStamp.nextStamps} of ${store.total_slots} stamps.`
            : `+${token.count} stamp${token.count > 1 ? 's' : ''} added! Now ${resStamp.nextStamps} of ${store.total_slots}.`,
          state: getScopedStoreState(req, store, customer.id),
        });
      }

      if (clean.startsWith('CHK-')) {
        return sendJson(res, 400, {
          ok: false,
          message: 'Counter code not recognized or expired. Ask the cashier for a new code.',
        });
      }

      const expected = store.store_code.toUpperCase();
      const shortMatch = store.short_name.toUpperCase();
      if (clean !== expected && clean !== shortMatch && !clean.includes(expected)) {
        return sendJson(res, 400, {
          ok: false,
          message: `Code "${clean}" didn't match this store.`,
        });
      }

      const cooldownMins = Number(store.self_scan_cooldown_minutes ?? 60);
      if (cooldownMins > 0 && customer.last_self_scan_at) {
        const elapsedMs = Date.now() - new Date(customer.last_self_scan_at).getTime();
        const cooldownMs = cooldownMins * 60 * 1000;
        if (elapsedMs < cooldownMs) {
          const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 60000));
          return sendJson(res, 429, {
            ok: false,
            cooldown: true,
            message: `Self check-in cooldown active (${waitMins}m left). Give your phone number to the cashier for instant stamping!`,
          });
        }
      }

      const resStamp = applyStampsToDbCustomer(
        store,
        customer,
        1,
        `Store QR check-in (${clean})`,
        { lastSelfScanAt: new Date().toISOString() }
      );

      broadcastStoreUpdate(slug, 'stamp-added');
      return sendJson(res, 200, {
        ok: true,
        added: 1,
        stamps: resStamp.nextStamps,
        total: store.total_slots,
        rolledOver: resStamp.rolledOver,
        message: resStamp.rolledOver
          ? `Card completed! Started new card at 1 of ${store.total_slots} stamps.`
          : `Stamp added! ${resStamp.nextStamps} of ${store.total_slots} stamps.`,
        state: getScopedStoreState(req, store, customer.id),
      });
    }

    // Start next card cycle
    if (req.method === 'POST' && subPath === '/cards/new') {
      const body = await readBody(req);
      requireCustomerOrStaff(req, store, body.customerId);
      const cust = db
        .prepare('SELECT * FROM customers WHERE id = ? AND store_id = ?')
        .get(body.customerId, store.id);
      if (!cust) return sendJson(res, 404, { ok: false, message: 'Customer not found.' });

      const nextCycle = (cust.card_cycle || 1) + 1;
      const now = new Date().toISOString();

      db.prepare(
        'UPDATE customers SET stamps = 0, card_cycle = ?, cards_completed = cards_completed + 1 WHERE id = ?'
      ).run(nextCycle, cust.id);

      db.prepare(
        `INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
         VALUES (?, ?, ?, ?, 'card_reset', 0, ?)`
      ).run(
        `hist-${Date.now()}`,
        store.id,
        cust.id,
        now,
        `Completed Card #${cust.card_cycle || 1} — Started Card #${nextCycle}`
      );

      broadcastStoreUpdate(slug, 'new-card');
      return sendJson(res, 200, {
        ok: true,
        state: getScopedStoreState(req, store, cust.id),
      });
    }

    // Redeem reward
    if (req.method === 'POST' && subPath === '/redemptions') {
      assertStoreActive(store);
      const body = await readBody(req);
      requireCustomerOrStaff(req, store, body.customerId);
      const customer = db
        .prepare('SELECT * FROM customers WHERE id = ? AND store_id = ?')
        .get(body.customerId, store.id);
      const reward = db
        .prepare('SELECT * FROM rewards WHERE id = ? AND store_id = ?')
        .get(body.rewardId, store.id);

      if (!customer || !reward) {
        return sendJson(res, 404, { ok: false, message: 'Customer or reward not found.' });
      }
      if (isRewardExpired(reward.expiry) || customer.stamps < reward.stamps_required) {
        return sendJson(res, 400, { ok: false, message: 'Reward is not eligible yet.' });
      }

      const cycle = customer.card_cycle || 1;
      const existing = db
        .prepare(
          'SELECT * FROM redemptions WHERE store_id = ? AND customer_id = ? AND reward_id = ? AND card_cycle = ?'
        )
        .get(store.id, customer.id, reward.id, cycle);

      if (existing) {
        return sendJson(res, 200, {
          ok: true,
          redemption: {
            ...existing,
            rewardId: existing.reward_id,
            rewardLabel: existing.reward_label,
            rewardTitle: existing.reward_title,
            customerId: existing.customer_id,
            customerName: existing.customer_name,
            customerPhone: existing.customer_phone,
            cardCycle: existing.card_cycle,
            redeemedAt: existing.redeemed_at,
            verified: Boolean(existing.verified),
            verifiedAt: existing.verified_at,
          },
          state: getScopedStoreState(req, store, customer.id),
        });
      }

      const candidate = String(body.code || '').trim().toUpperCase();
      const collision = candidate
        ? db.prepare('SELECT id FROM redemptions WHERE code = ?').get(candidate)
        : null;
      const code = candidate && !collision ? candidate : randomCode(6);
      const now = new Date().toISOString();
      const id = `red-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      db.prepare(
        `INSERT INTO redemptions (
          id, store_id, customer_id, reward_id, code, reward_label, reward_title,
          customer_name, customer_phone, card_cycle, redeemed_at, verified, verified_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL)`
      ).run(
        id,
        store.id,
        customer.id,
        reward.id,
        code,
        reward.label,
        reward.title,
        customer.name,
        customer.phone,
        cycle,
        now
      );

      db.prepare(
        `INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
         VALUES (?, ?, ?, ?, 'redeem', 0, ?)`
      ).run(
        `hist-${Date.now() + 1}`,
        store.id,
        customer.id,
        now,
        `Redeemed ${reward.label} (Code: ${code})`
      );

      broadcastStoreUpdate(slug, 'reward-redeemed');
      return sendJson(res, 201, {
        ok: true,
        redemption: {
          id,
          code,
          rewardId: reward.id,
          rewardLabel: reward.label,
          rewardTitle: reward.title,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          cardCycle: cycle,
          redeemedAt: now,
          verified: false,
          verifiedAt: null,
        },
        state: getScopedStoreState(req, store, customer.id),
      });
    }

    // STAFF ROUTES (Cashier or Owner)
    if (req.method === 'POST' && subPath === '/stamps') {
      assertStoreActive(store);
      requireStaff(req, slug, false);
      const body = await readBody(req);
      const cleanPhone = normalizePhone(body.phone);
      if (!cleanPhone || cleanPhone.length < 7) {
        return sendJson(res, 400, { ok: false, message: 'Valid phone required.' });
      }

      const stampCount = Math.max(1, Number(body.count || 1));
      const billAmount = Number(body.billAmount || 0);
      const noteParts = [`Counter stamp (+${stampCount})`];
      if (billAmount > 0) noteParts.push(`Bill ₹${billAmount.toLocaleString('en-IN')}`);
      const note = noteParts.join(' · ');

      const existing = db
        .prepare('SELECT * FROM customers WHERE store_id = ? AND normalized_phone = ?')
        .get(store.id, cleanPhone);

      if (existing) {
        applyStampsToDbCustomer(store, existing, stampCount, note);
        broadcastStoreUpdate(slug, 'stamp-added');
        return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
      }

      const limits = PLAN_LIMITS[store.plan] || PLAN_LIMITS.starter;
      const countRow = db
        .prepare('SELECT COUNT(*) AS total FROM customers WHERE store_id = ?')
        .get(store.id);
      if (countRow.total >= limits.maxCustomers) {
        return sendJson(res, 403, {
          ok: false,
          message: `Starter plan cap reached (${limits.maxCustomers} customers). Upgrade to Growth for unlimited members.`,
        });
      }

      const id = `cust-${Date.now()}`;
      const now = new Date().toISOString();
      const initialStamps = Math.min(store.total_slots || 15, stampCount);
      const name = String(body.name || '').trim() || `Guest ${cleanPhone.slice(-4)}`;
      const historyId = `hist-${Date.now()}`;

      db.prepare(
        `INSERT INTO customers (
          id, store_id, name, phone, normalized_phone, stamps, visits,
          total_stamps_earned, card_cycle, cards_completed, last_self_scan_at, joined_at
        ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 1, 0, NULL, ?)`
      ).run(
        id,
        store.id,
        name,
        formatPhoneDisplay(body.phone),
        cleanPhone,
        initialStamps,
        initialStamps,
        now
      );

      db.prepare(
        `INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
         VALUES (?, ?, ?, ?, 'stamp', ?, ?)`
      ).run(historyId, store.id, id, now, initialStamps, note);

      db.prepare(
        'INSERT OR REPLACE INTO last_stamp_actions (store_id, snapshot_json) VALUES (?, ?)'
      ).run(
        store.id,
        JSON.stringify({
          customerId: id,
          customerName: name,
          countAdded: initialStamps,
          prevStamps: 0,
          prevVisits: 0,
          prevTotalStampsEarned: 0,
          prevCardCycle: 1,
          prevCardsCompleted: 0,
          prevLastSelfScanAt: null,
          historyEntryId: historyId,
          createdNewCustomer: true,
          createdAt: now,
        })
      );

      broadcastStoreUpdate(slug, 'stamp-added');
      return sendJson(res, 201, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'POST' && subPath === '/stamps/undo') {
      requireStaff(req, slug, false);
      const body = await readBody(req);
      const lastRow = db
        .prepare('SELECT snapshot_json FROM last_stamp_actions WHERE store_id = ?')
        .get(store.id);
      const snap = lastRow ? JSON.parse(lastRow.snapshot_json) : null;

      if (snap && (!body.customerId || snap.customerId === body.customerId)) {
        if (snap.createdNewCustomer) {
          db.prepare('DELETE FROM customers WHERE id = ? AND store_id = ?').run(
            snap.customerId,
            store.id
          );
        } else {
          db.prepare(
            `UPDATE customers
             SET stamps = ?, visits = ?, total_stamps_earned = ?,
                 card_cycle = ?, cards_completed = ?, last_self_scan_at = ?
             WHERE id = ? AND store_id = ?`
          ).run(
            snap.prevStamps,
            snap.prevVisits,
            snap.prevTotalStampsEarned,
            snap.prevCardCycle,
            snap.prevCardsCompleted,
            snap.prevLastSelfScanAt || null,
            snap.customerId,
            store.id
          );
          db.prepare('DELETE FROM stamp_history WHERE id = ?').run(snap.historyEntryId);
        }
        db.prepare('DELETE FROM last_stamp_actions WHERE store_id = ?').run(store.id);
        broadcastStoreUpdate(slug, 'stamp-undone');
        return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
      }

      if (body.customerId) {
        const cust = db
          .prepare('SELECT * FROM customers WHERE id = ? AND store_id = ?')
          .get(body.customerId, store.id);
        if (cust && cust.stamps > 0) {
          db.prepare(
            'UPDATE customers SET stamps = MAX(0, stamps - 1), total_stamps_earned = MAX(0, total_stamps_earned - 1) WHERE id = ?'
          ).run(cust.id);
          db.prepare(
            `INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
             VALUES (?, ?, ?, ?, 'adjust', -1, 'Cashier adjustment (-1 stamp)')`
          ).run(`hist-${Date.now()}`, store.id, cust.id, new Date().toISOString());
        }
      }

      broadcastStoreUpdate(slug, 'stamp-undone');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'POST' && subPath === '/counter-tokens') {
      requireStaff(req, slug, false);
      const body = await readBody(req);
      const count = Math.max(1, Number(body.count || 1));
      const ttlMs = (Number(body.ttlMinutes) || 5) * 60 * 1000;
      const code = `CHK-${randomCode(4)}`;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + ttlMs);

      db.prepare(
        `INSERT OR REPLACE INTO counter_tokens (code, store_id, count, created_at, expires_at, used)
         VALUES (?, ?, ?, ?, ?, 0)`
      ).run(code, store.id, count, now.toISOString(), expiresAt.toISOString());

      broadcastStoreUpdate(slug, 'counter-token');
      return sendJson(res, 201, { ok: true, code, state: getStoreState(slug) });
    }

    if (req.method === 'POST' && subPath === '/redemptions/verify') {
      requireStaff(req, slug, false);
      const body = await readBody(req);
      const raw = String(body.code || '').trim().toUpperCase();
      const normalized = raw.replace(/^STAMPCART-REDEEM:/, '').trim();

      const match = db
        .prepare('SELECT * FROM redemptions WHERE store_id = ? AND code = ?')
        .get(store.id, normalized);

      if (!match) {
        return sendJson(res, 404, {
          ok: false,
          message: 'Code not found. Ask customer to check their reward screen.',
        });
      }
      if (match.verified) {
        return sendJson(res, 400, {
          ok: false,
          message: `Code ${normalized} was already verified.`,
        });
      }

      const now = new Date().toISOString();
      db.prepare('UPDATE redemptions SET verified = 1, verified_at = ? WHERE id = ?').run(
        now,
        match.id
      );

      broadcastStoreUpdate(slug, 'redemption-verified');
      return sendJson(res, 200, {
        ok: true,
        message: `Verified ${match.reward_label} for ${match.customer_name}!`,
        state: getStoreState(slug),
      });
    }

    // OWNER-ONLY ROUTES
    if (req.method === 'POST' && subPath === '/rewards') {
      requireStaff(req, slug, true);
      const body = await readBody(req);

      const limits = PLAN_LIMITS[store.plan] || PLAN_LIMITS.starter;
      const rewardCount = db
        .prepare('SELECT COUNT(*) AS total FROM rewards WHERE store_id = ?')
        .get(store.id).total;
      if (rewardCount >= limits.maxRewards) {
        const rewardWord = limits.maxRewards === 1 ? '1 reward' : `${limits.maxRewards} rewards`;
        return sendJson(res, 403, {
          ok: false,
          message: `${limits.name} plan allows up to ${rewardWord}. Upgrade your plan to add more milestones.`,
        });
      }

      const id = `r-${Date.now()}`;
      const createdReward = {
        id,
        stampsRequired: Math.max(1, Number(body.stampsRequired || 5)),
        label: String(body.label || '15% OFF').trim(),
        title: String(body.title || 'Special Loyalty Reward').trim(),
        color: body.color === 'amber' ? 'amber' : 'brand',
        expiry: body.expiry || '2026-12-31',
      };
      db.prepare(
        'INSERT INTO rewards (id, store_id, stamps_required, label, title, color, expiry) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(
        createdReward.id,
        store.id,
        createdReward.stampsRequired,
        createdReward.label,
        createdReward.title,
        createdReward.color,
        createdReward.expiry
      );

      broadcastStoreUpdate(slug, 'rewards-updated');
      return sendJson(res, 201, {
        ok: true,
        reward: createdReward,
        state: getStoreState(slug),
      });
    }

    const rewardPatchMatch = subPath.match(/^\/rewards\/([^/]+)$/);
    if (req.method === 'PATCH' && rewardPatchMatch) {
      requireStaff(req, slug, true);
      const rewardId = decodeURIComponent(rewardPatchMatch[1]);
      const body = await readBody(req);
      const existing = db
        .prepare('SELECT * FROM rewards WHERE id = ? AND store_id = ?')
        .get(rewardId, store.id);
      if (!existing) return sendJson(res, 404, { ok: false, message: 'Reward not found.' });

      db.prepare(
        'UPDATE rewards SET stamps_required = ?, label = ?, title = ?, color = ?, expiry = ? WHERE id = ?'
      ).run(
        body.stampsRequired !== undefined
          ? Math.max(1, Number(body.stampsRequired))
          : existing.stamps_required,
        body.label !== undefined ? String(body.label).trim() : existing.label,
        body.title !== undefined ? String(body.title).trim() : existing.title,
        body.color !== undefined ? body.color : existing.color,
        body.expiry !== undefined ? body.expiry : existing.expiry,
        rewardId
      );

      broadcastStoreUpdate(slug, 'rewards-updated');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'DELETE' && rewardPatchMatch) {
      requireStaff(req, slug, true);
      const rewardId = decodeURIComponent(rewardPatchMatch[1]);
      db.prepare('DELETE FROM rewards WHERE id = ? AND store_id = ?').run(rewardId, store.id);
      broadcastStoreUpdate(slug, 'rewards-updated');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'PATCH' && subPath === '/settings') {
      requireStaff(req, slug, true);
      const body = await readBody(req);
      const nextSlots =
        body.totalSlots !== undefined
          ? Math.min(30, Math.max(4, Number(body.totalSlots) || 15))
          : store.total_slots;
      const nextPinHash =
        body.pin && String(body.pin).trim().length >= 4
          ? hashSecret(String(body.pin).trim())
          : store.staff_pin_hash;

      const nextThemeJson =
        body.theme && typeof body.theme === 'object'
          ? JSON.stringify(body.theme)
          : store.theme_json || JSON.stringify(SEED_BUSINESS.theme);

      db.prepare(
        `UPDATE stores
         SET name = ?, short_name = ?, address = ?, store_code = ?,
             total_slots = ?, amount_per_stamp = ?, self_scan_cooldown_minutes = ?,
             staff_pin_hash = ?, theme_json = ?
         WHERE id = ?`
      ).run(
        body.name?.trim() || store.name,
        body.shortName?.trim() || store.short_name,
        body.address !== undefined ? String(body.address).trim() : store.address,
        body.storeCode?.trim().toUpperCase() || store.store_code,
        nextSlots,
        body.amountPerStamp !== undefined
          ? Math.max(0, Number(body.amountPerStamp) || 0)
          : store.amount_per_stamp,
        body.selfScanCooldownMinutes !== undefined
          ? Math.max(0, Number(body.selfScanCooldownMinutes) || 0)
          : store.self_scan_cooldown_minutes,
        nextPinHash,
        nextThemeJson,
        store.id
      );

      broadcastStoreUpdate(slug, 'settings-updated');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'POST' && subPath === '/menu') {
      requireStaff(req, slug, true);
      const body = await readBody(req);
      if (!body.name?.trim()) {
        return sendJson(res, 400, { ok: false, message: 'Menu item name required.' });
      }
      const menu = JSON.parse(store.menu_json);
      const item = {
        id: `m-${Date.now()}`,
        name: body.name.trim(),
        price: Math.max(0, Number(body.price) || 0),
        category: body.category?.trim() || 'Coffee',
        veg: body.veg !== false,
        description: body.description?.trim() || '',
      };
      db.prepare('UPDATE stores SET menu_json = ? WHERE id = ?').run(
        JSON.stringify([item, ...menu]),
        store.id
      );
      broadcastStoreUpdate(slug, 'menu-updated');
      return sendJson(res, 201, { ok: true, state: getStoreState(slug) });
    }

    const menuDeleteMatch = subPath.match(/^\/menu\/([^/]+)$/);
    if (req.method === 'DELETE' && menuDeleteMatch) {
      requireStaff(req, slug, true);
      const itemId = decodeURIComponent(menuDeleteMatch[1]);
      const menu = JSON.parse(store.menu_json).filter((m) => m.id !== itemId);
      db.prepare('UPDATE stores SET menu_json = ? WHERE id = ?').run(
        JSON.stringify(menu),
        store.id
      );
      broadcastStoreUpdate(slug, 'menu-updated');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'GET' && subPath === '/payments') {
      requireStaff(req, slug, true);
      const { configured } = getRazorpayConfig();
      return sendJson(res, 200, {
        ok: true,
        razorpayConfigured: configured,
        payments: getStorePayments(store.id),
      });
    }

    if (req.method === 'POST' && subPath === '/plan') {
      requireStaff(req, slug, true);
      const body = await readBody(req);
      const nextPlan = PLAN_LIMITS[body.plan] ? body.plan : store.plan;
      const nextCycle =
        body.billingCycle === 'monthly' || body.billingCycle === 'yearly'
          ? body.billingCycle
          : store.billing_cycle;

      const { configured: razorpayConfigured } = getRazorpayConfig();
      if (razorpayConfigured && nextPlan !== 'trial' && nextPlan !== store.plan) {
        return sendJson(res, 402, {
          ok: false,
          paymentRequired: true,
          message: 'Complete Razorpay checkout to switch to a paid plan.',
        });
      }

      db.prepare('UPDATE stores SET plan = ?, billing_cycle = ? WHERE id = ?').run(
        nextPlan,
        nextCycle,
        store.id
      );
      broadcastStoreUpdate(slug, 'plan-updated');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    if (req.method === 'GET' && subPath === '/export.csv') {
      requireStaff(req, slug, true);
      const limits = PLAN_LIMITS[store.plan] || PLAN_LIMITS.starter;
      if (!limits.allowCsvExport) {
        return sendJson(res, 403, {
          ok: false,
          message: 'CSV export requires the Growth or Pro plan.',
        });
      }
      const rows = db
        .prepare(
          'SELECT name, phone, stamps, visits, total_stamps_earned, card_cycle, cards_completed, joined_at FROM customers WHERE store_id = ? ORDER BY joined_at DESC'
        )
        .all(store.id);
      const header = 'Name,Phone,CurrentStamps,Visits,TotalStampsEarned,CardCycle,CardsCompleted,JoinedAt';
      const lines = rows.map((r) =>
        [
          `"${String(r.name).replace(/"/g, '""')}"`,
          `"${String(r.phone).replace(/"/g, '""')}"`,
          r.stamps,
          r.visits,
          r.total_stamps_earned,
          r.card_cycle,
          r.cards_completed,
          r.joined_at,
        ].join(',')
      );
      const csv = [header, ...lines].join('\n');
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${store.slug}-customers.csv"`,
        'Access-Control-Allow-Origin': '*',
      });
      res.end(csv);
      return;
    }

    if (req.method === 'POST' && subPath === '/reset') {
      requireStaff(req, slug, true);
      resetDemoStore(store.id);
      broadcastStoreUpdate(slug, 'reset');
      return sendJson(res, 200, { ok: true, state: getStoreState(slug) });
    }

    return sendJson(res, 404, { ok: false, message: 'Route not found.' });
  } catch (err) {
    return sendJson(res, err.status || 500, {
      ok: false,
      message: err.message || 'Internal server error',
    });
  }
});

server.listen(PORT, () => {
  console.log(`PerkCard API & Server listening on http://localhost:${PORT}`);
});
