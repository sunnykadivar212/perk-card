import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { SEED_BUSINESS, SEED_CUSTOMERS, SEED_REWARDS } from '../src/data/seed.js';
import { hashSecret, PLAN_LIMITS } from './auth.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, 'data', 'stampcart.db');

mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new DatabaseSync(DB_PATH);

export function initDatabase() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS owners (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL DEFAULT 'Owner',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stores (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      logo TEXT NOT NULL DEFAULT '/logo.svg',
      address TEXT NOT NULL DEFAULT '',
      store_code TEXT UNIQUE NOT NULL,
      total_slots INTEGER NOT NULL DEFAULT 15,
      amount_per_stamp INTEGER NOT NULL DEFAULT 200,
      self_scan_cooldown_minutes INTEGER NOT NULL DEFAULT 60,
      staff_pin_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'growth',
      billing_cycle TEXT NOT NULL DEFAULT 'yearly',
      status TEXT NOT NULL DEFAULT 'active',
      owner_id TEXT REFERENCES owners(id) ON DELETE SET NULL,
      owner_email TEXT NOT NULL,
      owner_name TEXT NOT NULL DEFAULT 'Owner',
      owner_password_hash TEXT NOT NULL,
      links_json TEXT NOT NULL,
      menu_json TEXT NOT NULL,
      theme_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rewards (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      stamps_required INTEGER NOT NULL,
      label TEXT NOT NULL,
      title TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT 'red',
      expiry TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      normalized_phone TEXT NOT NULL,
      stamps INTEGER NOT NULL DEFAULT 0,
      visits INTEGER NOT NULL DEFAULT 0,
      total_stamps_earned INTEGER NOT NULL DEFAULT 0,
      card_cycle INTEGER NOT NULL DEFAULT 1,
      cards_completed INTEGER NOT NULL DEFAULT 0,
      last_self_scan_at TEXT,
      joined_at TEXT NOT NULL,
      UNIQUE(store_id, normalized_phone)
    );

    CREATE TABLE IF NOT EXISTS stamp_history (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS redemptions (
      id TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      reward_id TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      reward_label TEXT NOT NULL,
      reward_title TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      card_cycle INTEGER NOT NULL DEFAULT 1,
      redeemed_at TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS counter_tokens (
      code TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      count INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      used_at TEXT,
      used_by_customer_id TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
      owner_id TEXT REFERENCES owners(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      email TEXT,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS last_stamp_actions (
      store_id TEXT PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
      snapshot_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS superadmin_sessions (
      token TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
  `);

  // Safe migration for existing DBs created before stores.status / theme_json / owner_id existed
  const storeCols = db.prepare('PRAGMA table_info(stores)').all();
  if (!storeCols.some((c) => c.name === 'status')) {
    db.exec("ALTER TABLE stores ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  }
  if (!storeCols.some((c) => c.name === 'theme_json')) {
    db.exec('ALTER TABLE stores ADD COLUMN theme_json TEXT');
  }
  if (!storeCols.some((c) => c.name === 'owner_id')) {
    db.exec('ALTER TABLE stores ADD COLUMN owner_id TEXT');
  }

  const sessionCols = db.prepare('PRAGMA table_info(sessions)').all();
  if (!sessionCols.some((c) => c.name === 'owner_id')) {
    db.exec('ALTER TABLE sessions ADD COLUMN owner_id TEXT');
  }

  // Backfill owners table from any existing stores lacking owner_id
  const unlinkedStores = db
    .prepare("SELECT id, owner_email, owner_name, owner_password_hash, created_at FROM stores WHERE owner_id IS NULL OR owner_id = ''")
    .all();
  for (const s of unlinkedStores) {
    const email = String(s.owner_email || '').trim().toLowerCase();
    if (!email) continue;
    const owner = ensureOwnerRecord({
      email,
      name: s.owner_name || 'Owner',
      passwordHash: s.owner_password_hash,
      createdAt: s.created_at,
    });
    db.prepare('UPDATE stores SET owner_id = ? WHERE id = ?').run(owner.id, s.id);
  }

  const existing = db.prepare('SELECT id FROM stores WHERE id = ?').get(SEED_BUSINESS.id);
  if (!existing) {
    seedStore(SEED_BUSINESS.id);
  }
}

function normalizePhoneDigits(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function getOwnerByEmail(email = '') {
  const normalized = String(email).trim().toLowerCase();
  if (!normalized) return null;
  return db.prepare('SELECT * FROM owners WHERE email = ?').get(normalized);
}

export function getOwnerById(id = '') {
  if (!id) return null;
  return db.prepare('SELECT * FROM owners WHERE id = ?').get(id);
}

export function ensureOwnerRecord({ email, name = 'Owner', passwordHash, createdAt }) {
  const normalized = String(email || '').trim().toLowerCase();
  const existing = getOwnerByEmail(normalized);
  if (existing) return existing;

  const id = `owner-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const now = createdAt || new Date().toISOString();
  db.prepare(
    'INSERT INTO owners (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, normalized, String(name || 'Owner').trim() || 'Owner', passwordHash, now);
  return getOwnerById(id);
}

function slugifyName(name = '') {
  return (
    String(name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'store'
  );
}

/**
 * Create a store (restaurant/café) under an existing owner record and seed default rewards.
 */
export function createStoreWithDefaults({
  owner,
  businessName,
  shortName,
  address,
  totalSlots = 10,
  amountPerStamp = 200,
  selfScanCooldownMinutes = 60,
  pinHash,
  plan = 'growth',
  billingCycle = 'yearly',
  theme,
}) {
  const baseSlug = slugifyName(businessName);
  let slug = baseSlug;
  let counter = 2;
  while (getStoreBySlug(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  const storeId = slug;
  const codePrefix =
    slug.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6) || 'STORE';
  let storeCode = `${codePrefix}-${Math.floor(100 + Math.random() * 899)}`;
  while (db.prepare('SELECT id FROM stores WHERE store_code = ?').get(storeCode)) {
    storeCode = `${codePrefix}-${Math.floor(100 + Math.random() * 899)}`;
  }

  const now = new Date().toISOString();
  const slots = Math.min(30, Math.max(4, Number(totalSlots) || 10));
  const spend = Math.max(0, Number(amountPerStamp ?? 200));
  const cooldown = Math.max(0, Number(selfScanCooldownMinutes ?? 60));
  const cleanName = String(businessName).trim();
  const cleanShort = String(shortName || '').trim() || cleanName.slice(0, 18);

  db.prepare(`
    INSERT INTO stores (
      id, slug, name, short_name, logo, address, store_code,
      total_slots, amount_per_stamp, self_scan_cooldown_minutes,
      staff_pin_hash, plan, billing_cycle, status, owner_id, owner_email, owner_name,
      owner_password_hash, links_json, menu_json, theme_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    storeId,
    slug,
    cleanName,
    cleanShort,
    '/logo.svg',
    String(address || '').trim() || 'Main Street',
    storeCode,
    slots,
    spend,
    cooldown,
    pinHash,
    plan,
    billingCycle,
    'active',
    owner.id,
    owner.email,
    owner.name,
    owner.password_hash,
    JSON.stringify(SEED_BUSINESS.links),
    JSON.stringify(SEED_BUSINESS.menu.slice(0, 4)),
    JSON.stringify(theme || SEED_BUSINESS.theme),
    now
  );

  // Seed default rewards respecting plan limits (1 for Free Trial, 2 otherwise)
  const insertReward = db.prepare(
    'INSERT INTO rewards (id, store_id, stamps_required, label, title, color, expiry) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  if (plan !== 'trial') {
    insertReward.run(
      `r-${Date.now()}-1`,
      storeId,
      Math.min(5, slots),
      '15% OFF',
      `Get 15% OFF on your ${Math.min(5, slots)}th visit at ${cleanName}`,
      'brand',
      '2027-12-31'
    );
  }
  insertReward.run(
    `r-${Date.now()}-2`,
    storeId,
    slots,
    'FREE TREAT',
    `Get a Free Treat on your ${slots}th visit`,
    'amber',
    '2027-12-31'
  );

  return getStoreBySlug(slug);
}

export function seedStore(storeId = SEED_BUSINESS.id) {
  const now = new Date().toISOString();
  const demoEmail = 'owner@teapost.demo';
  const existingOwner = getOwnerByEmail(demoEmail);
  const demoOwner =
    existingOwner ||
    ensureOwnerRecord({
      email: demoEmail,
      name: 'Tea Post Owner',
      passwordHash: hashSecret('teapost123'),
      createdAt: now,
    });

  db.prepare(`
    INSERT OR REPLACE INTO stores (
      id, slug, name, short_name, logo, address, store_code,
      total_slots, amount_per_stamp, self_scan_cooldown_minutes,
      staff_pin_hash, plan, billing_cycle, status, owner_id, owner_email, owner_name,
      owner_password_hash, links_json, menu_json, theme_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    storeId,
    storeId,
    SEED_BUSINESS.name,
    SEED_BUSINESS.shortName,
    SEED_BUSINESS.logo,
    SEED_BUSINESS.address,
    SEED_BUSINESS.storeCode,
    SEED_BUSINESS.totalSlots,
    SEED_BUSINESS.amountPerStamp,
    SEED_BUSINESS.selfScanCooldownMinutes,
    hashSecret(SEED_BUSINESS.pin || '1234'),
    'growth',
    'yearly',
    'active',
    demoOwner.id,
    demoOwner.email,
    demoOwner.name,
    demoOwner.password_hash,
    JSON.stringify(SEED_BUSINESS.links),
    JSON.stringify(SEED_BUSINESS.menu),
    JSON.stringify(SEED_BUSINESS.theme),
    now
  );

  const insertReward = db.prepare(`
    INSERT INTO rewards (id, store_id, stamps_required, label, title, color, expiry)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of SEED_REWARDS) {
    insertReward.run(r.id, storeId, r.stampsRequired, r.label, r.title, r.color, r.expiry);
  }

  const insertCust = db.prepare(`
    INSERT INTO customers (
      id, store_id, name, phone, normalized_phone, stamps, visits,
      total_stamps_earned, card_cycle, cards_completed, last_self_scan_at, joined_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertHist = db.prepare(`
    INSERT INTO stamp_history (id, store_id, customer_id, date, type, count, note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of SEED_CUSTOMERS) {
    insertCust.run(
      c.id,
      storeId,
      c.name,
      c.phone,
      normalizePhoneDigits(c.phone),
      c.stamps,
      c.visits,
      c.totalStampsEarned,
      c.cardCycle || 1,
      c.cardsCompleted || 0,
      c.lastSelfScanAt || null,
      c.joinedAt
    );
    for (const h of c.history || []) {
      insertHist.run(h.id, storeId, c.id, h.date, h.type, h.count, h.note);
    }
  }
}

export function resetDemoStore(storeId = SEED_BUSINESS.id) {
  db.prepare('DELETE FROM last_stamp_actions WHERE store_id = ?').run(storeId);
  db.prepare('DELETE FROM counter_tokens WHERE store_id = ?').run(storeId);
  db.prepare('DELETE FROM redemptions WHERE store_id = ?').run(storeId);
  db.prepare('DELETE FROM stamp_history WHERE store_id = ?').run(storeId);
  db.prepare('DELETE FROM customers WHERE store_id = ?').run(storeId);
  db.prepare('DELETE FROM rewards WHERE store_id = ?').run(storeId);
  seedStore(storeId);
}

export function getStoreBySlug(slug) {
  return db.prepare('SELECT * FROM stores WHERE slug = ?').get(slug);
}

export function getStoreState(slug) {
  const store = getStoreBySlug(slug);
  if (!store) return null;

  const rewards = db
    .prepare(
      'SELECT id, stamps_required AS stampsRequired, label, title, color, expiry FROM rewards WHERE store_id = ? ORDER BY stamps_required ASC'
    )
    .all(store.id);

  const customerRows = db
    .prepare(
      `SELECT id, name, phone, stamps, visits, total_stamps_earned AS totalStampsEarned,
              card_cycle AS cardCycle, cards_completed AS cardsCompleted,
              last_self_scan_at AS lastSelfScanAt, joined_at AS joinedAt
       FROM customers WHERE store_id = ? ORDER BY joined_at DESC`
    )
    .all(store.id);

  const historyStmt = db.prepare(
    'SELECT id, date, type, count, note FROM stamp_history WHERE customer_id = ? ORDER BY date DESC LIMIT 40'
  );

  const customers = customerRows.map((c) => ({
    ...c,
    history: historyStmt.all(c.id),
  }));

  const redemptions = db
    .prepare(
      `SELECT id, code, reward_id AS rewardId, reward_label AS rewardLabel,
              reward_title AS rewardTitle, customer_id AS customerId,
              customer_name AS customerName, customer_phone AS customerPhone,
              card_cycle AS cardCycle, redeemed_at AS redeemedAt,
              verified, verified_at AS verifiedAt
       FROM redemptions WHERE store_id = ? ORDER BY redeemed_at DESC`
    )
    .all(store.id)
    .map((r) => ({ ...r, verified: Boolean(r.verified) }));

  const counterTokens = db
    .prepare(
      `SELECT code, count, created_at AS createdAt, expires_at AS expiresAt,
              used, used_at AS usedAt, used_by_customer_id AS usedByCustomerId
       FROM counter_tokens WHERE store_id = ? ORDER BY created_at DESC LIMIT 10`
    )
    .all(store.id)
    .map((t) => ({ ...t, used: Boolean(t.used) }));

  const lastActionRow = db
    .prepare('SELECT snapshot_json FROM last_stamp_actions WHERE store_id = ?')
    .get(store.id);

  return {
    version: 2,
    business: {
      id: store.id,
      slug: store.slug,
      name: store.name,
      shortName: store.short_name,
      logo: store.logo,
      address: store.address,
      storeCode: store.store_code,
      totalSlots: store.total_slots,
      amountPerStamp: store.amount_per_stamp,
      selfScanCooldownMinutes: store.self_scan_cooldown_minutes,
      plan: store.plan,
      billingCycle: store.billing_cycle,
      status: store.status || 'active',
      ownerEmail: store.owner_email,
      ownerName: store.owner_name,
      links: JSON.parse(store.links_json),
      menu: JSON.parse(store.menu_json),
      theme: (() => {
        const parsed = store.theme_json ? JSON.parse(store.theme_json) : null;
        if (!parsed || parsed.id === 'tea-green') return SEED_BUSINESS.theme;
        return parsed;
      })(),
    },
    rewards,
    customers,
    activeCustomerId: customers[0]?.id || null,
    redemptions,
    counterTokens,
    lastStampAction: lastActionRow ? JSON.parse(lastActionRow.snapshot_json) : null,
    updatedAt: new Date().toISOString(),
  };
}

export function getOwnerStoresOverview({ ownerId, ownerEmail }) {
  const normalizedEmail = String(ownerEmail || '').trim().toLowerCase();
  const rows = db
    .prepare(
      `SELECT
         s.id,
         s.slug,
         s.name,
         s.short_name AS shortName,
         s.address,
         s.store_code AS storeCode,
         s.total_slots AS totalSlots,
         s.amount_per_stamp AS amountPerStamp,
         s.plan,
         s.billing_cycle AS billingCycle,
         s.status,
         s.owner_id AS ownerId,
         s.owner_email AS ownerEmail,
         s.owner_name AS ownerName,
         s.created_at AS createdAt,
         (SELECT COUNT(*) FROM customers c WHERE c.store_id = s.id) AS customerCount,
         (SELECT COALESCE(SUM(c.total_stamps_earned), 0) FROM customers c WHERE c.store_id = s.id) AS totalStamps,
         (SELECT COUNT(*) FROM redemptions r WHERE r.store_id = s.id) AS redemptionCount
       FROM stores s
       WHERE (? != '' AND s.owner_id = ?) OR (? != '' AND LOWER(s.owner_email) = ?)
       ORDER BY s.created_at ASC`
    )
    .all(ownerId || '', ownerId || '', normalizedEmail, normalizedEmail);

  const PLAN_RANK = { trial: 0, starter: 1, growth: 2, pro: 3 };
  let highestPlan = rows[0]?.plan || 'growth';
  let maxLocations = 1;

  for (const r of rows) {
    const limits = PLAN_LIMITS[r.plan] || PLAN_LIMITS.starter;
    if ((limits.maxLocations || 1) > maxLocations) {
      maxLocations = limits.maxLocations || 1;
    }
    if ((PLAN_RANK[r.plan] ?? 0) > (PLAN_RANK[highestPlan] ?? 0)) {
      highestPlan = r.plan;
    }
  }

  return {
    stores: rows,
    locationsUsed: rows.length,
    maxLocations,
    highestPlan,
  };
}

export function getAllStoresOverview() {
  const rows = db
    .prepare(
      `SELECT
         s.id,
         s.slug,
         s.name,
         s.short_name AS shortName,
         s.address,
         s.store_code AS storeCode,
         s.total_slots AS totalSlots,
         s.amount_per_stamp AS amountPerStamp,
         s.self_scan_cooldown_minutes AS selfScanCooldownMinutes,
         s.plan,
         s.billing_cycle AS billingCycle,
         s.status,
         s.owner_id AS ownerId,
         s.owner_email AS ownerEmail,
         s.owner_name AS ownerName,
         s.created_at AS createdAt,
         (SELECT COUNT(*) FROM customers c WHERE c.store_id = s.id) AS customerCount,
         (SELECT COALESCE(SUM(c.total_stamps_earned), 0) FROM customers c WHERE c.store_id = s.id) AS totalStamps,
         (SELECT COUNT(*) FROM redemptions r WHERE r.store_id = s.id) AS redemptionCount,
         (SELECT COUNT(*) FROM rewards rw WHERE rw.store_id = s.id) AS rewardCount
       FROM stores s
       ORDER BY s.created_at DESC`
    )
    .all();

  let estimatedMrr = 0;
  let totalCustomers = 0;
  let totalStamps = 0;
  let totalRedemptions = 0;
  let activeStores = 0;

  for (const row of rows) {
    const status = row.status || 'active';
    if (status === 'active') {
      activeStores += 1;
      const pricing = PLAN_LIMITS[row.plan] || PLAN_LIMITS.starter;
      estimatedMrr += row.billingCycle === 'monthly' ? pricing.monthly : pricing.yearly;
    }
    totalCustomers += row.customerCount || 0;
    totalStamps += row.totalStamps || 0;
    totalRedemptions += row.redemptionCount || 0;
  }

  return {
    summary: {
      totalStores: rows.length,
      activeStores,
      totalCustomers,
      totalStamps,
      totalRedemptions,
      estimatedMrr,
    },
    stores: rows,
  };
}

export function getAllCustomersOverview() {
  return db
    .prepare(
      `SELECT
         c.id,
         c.name,
         c.phone,
         c.normalized_phone AS normalizedPhone,
         c.stamps,
         c.visits,
         c.total_stamps_earned AS totalStampsEarned,
         c.card_cycle AS cardCycle,
         c.cards_completed AS cardsCompleted,
         c.last_self_scan_at AS lastSelfScanAt,
         c.joined_at AS joinedAt,
         s.slug AS storeSlug,
         s.name AS storeName,
         s.store_code AS storeCode,
         s.total_slots AS totalSlots,
         (SELECT COUNT(*) FROM redemptions r WHERE r.customer_id = c.id) AS redemptionCount
       FROM customers c
       JOIN stores s ON s.id = c.store_id
       ORDER BY c.joined_at DESC`
    )
    .all();
}

export function getCustomerWallet(rawPhone = '') {
  const cleanPhone = normalizePhoneDigits(rawPhone);
  if (!cleanPhone || cleanPhone.length < 7) return [];

  const rows = db
    .prepare(
      `SELECT
         c.id AS customerId,
         c.name AS customerName,
         c.phone AS customerPhone,
         c.stamps,
         c.visits,
         c.total_stamps_earned AS totalStampsEarned,
         c.card_cycle AS cardCycle,
         c.cards_completed AS cardsCompleted,
         c.joined_at AS joinedAt,
         s.slug AS storeSlug,
         s.name AS storeName,
         s.short_name AS storeShortName,
         s.address AS storeAddress,
         s.store_code AS storeCode,
         s.total_slots AS totalSlots,
         s.theme_json AS themeJson
       FROM customers c
       JOIN stores s ON s.id = c.store_id
       WHERE c.normalized_phone = ? AND s.status = 'active'
       ORDER BY c.stamps DESC, c.joined_at DESC`
    )
    .all(cleanPhone);

  const rewardCountStmt = db.prepare(
    'SELECT COUNT(*) AS unlocked FROM rewards WHERE store_id = ? AND stamps_required <= ?'
  );

  return rows.map((r) => ({
    customerId: r.customerId,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    stamps: r.stamps,
    visits: r.visits,
    totalStampsEarned: r.totalStampsEarned,
    cardCycle: r.cardCycle || 1,
    cardsCompleted: r.cardsCompleted || 0,
    joinedAt: r.joinedAt,
    storeSlug: r.storeSlug,
    storeName: r.storeName,
    storeShortName: r.storeShortName,
    storeAddress: r.storeAddress,
    storeCode: r.storeCode,
    totalSlots: r.totalSlots,
    theme: r.themeJson ? JSON.parse(r.themeJson) : SEED_BUSINESS.theme,
    unlockedRewards: rewardCountStmt.get(r.storeSlug, r.stamps)?.unlocked || 0,
  }));
}
