import { SEED_BUSINESS, SEED_CUSTOMERS, SEED_REWARDS } from '../data/seed';

export const STORAGE_KEY = 'stampcart_state_v1';
export const AUTH_STORAGE_KEY = 'stampcart_auth_v1';
export const SUPERADMIN_STORAGE_KEY = 'stampcart_superadmin_v1';
const CUSTOMER_SESSION_PREFIX = 'stampcart_cust_';
const CUSTOMER_TOKEN_PREFIX = 'stampcart_cust_token_';
const MEMBER_IDENTITY_KEY = 'stampcart_member_v1';

// In-memory fallback when localStorage is unavailable or blocked
let memoryStore = null;

export function createSeedState() {
  return {
    version: 2,
    business: structuredClone(SEED_BUSINESS),
    rewards: structuredClone(SEED_REWARDS),
    customers: structuredClone(SEED_CUSTOMERS),
    activeCustomerId: SEED_CUSTOMERS[0].id,
    redemptions: [],
    counterTokens: [],
    lastStampAction: null,
    updatedAt: new Date().toISOString(),
  };
}

function hydrateState(parsed) {
  const isLegacyBorcella = parsed.business?.id === 'borcella';
  const isLegacyLightTheme =
    !parsed.business?.theme || parsed.business?.theme?.id === 'tea-green';
  const business = {
    ...structuredClone(SEED_BUSINESS),
    ...parsed.business,
    ...(isLegacyLightTheme ? { theme: structuredClone(SEED_BUSINESS.theme) } : {}),
    ...(isLegacyBorcella
      ? {
          id: SEED_BUSINESS.id,
          slug: SEED_BUSINESS.id,
          name: SEED_BUSINESS.name,
          shortName: SEED_BUSINESS.shortName,
          storeCode: SEED_BUSINESS.storeCode,
        }
      : {}),
  };
  const customers = parsed.customers.map((c) => ({
    cardCycle: 1,
    cardsCompleted: 0,
    lastSelfScanAt: null,
    ...c,
  }));
  const redemptions = Array.isArray(parsed.redemptions)
    ? parsed.redemptions.map((r) => ({ cardCycle: 1, ...r }))
    : [];

  return {
    ...parsed,
    version: 2,
    business,
    customers,
    redemptions,
    counterTokens: Array.isArray(parsed.counterTokens) ? parsed.counterTokens : [],
    lastStampAction: parsed.lastStampAction || null,
  };
}

export function loadStateSync() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveStateSync(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.business || !Array.isArray(parsed.customers)) {
      const seed = createSeedState();
      saveStateSync(seed);
      return seed;
    }
    return hydrateState(parsed);
  } catch {
    if (!memoryStore) {
      memoryStore = createSeedState();
    }
    return memoryStore;
  }
}

export function saveStateSync(state) {
  const next = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  memoryStore = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Graceful fallback to memoryStore when storage quota or access fails
  }
  return next;
}

export function getSavedCustomerId(slug = 'teapost') {
  try {
    return window.localStorage.getItem(`${CUSTOMER_SESSION_PREFIX}${slug}`) || null;
  } catch {
    return null;
  }
}

export function saveCustomerId(slug = 'teapost', customerId) {
  try {
    if (customerId) {
      window.localStorage.setItem(`${CUSTOMER_SESSION_PREFIX}${slug}`, customerId);
    }
  } catch {
    // Ignore storage failures
  }
}

export function getCustomerToken(slug = 'teapost') {
  try {
    return window.localStorage.getItem(`${CUSTOMER_TOKEN_PREFIX}${slug}`) || null;
  } catch {
    return null;
  }
}

export function saveCustomerToken(slug = 'teapost', token) {
  try {
    if (token) {
      window.localStorage.setItem(`${CUSTOMER_TOKEN_PREFIX}${slug}`, token);
    }
  } catch {
    // Ignore storage failures
  }
}

export function getAnyCustomerToken(preferredSlug = 'teapost') {
  const preferred = getCustomerToken(preferredSlug);
  if (preferred) return preferred;
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(CUSTOMER_TOKEN_PREFIX)) {
        const val = window.localStorage.getItem(k);
        if (val) return val;
      }
    }
  } catch {
    // Ignore storage failures
  }
  return null;
}

export function getMemberIdentity() {
  try {
    const raw = window.localStorage.getItem(MEMBER_IDENTITY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveMemberIdentity(identity) {
  try {
    if (identity?.phone) {
      window.localStorage.setItem(
        MEMBER_IDENTITY_KEY,
        JSON.stringify({
          phone: identity.phone,
          name: identity.name || '',
        })
      );
    }
  } catch {
    // Ignore storage failures
  }
}

export function getAuthSession() {
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(session) {
  try {
    if (session) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('perkcard-auth-changed'));
  }
}

export function getSuperAdminSession() {
  try {
    const raw = window.sessionStorage.getItem(SUPERADMIN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSuperAdminSession(session) {
  try {
    if (session) {
      window.sessionStorage.setItem(SUPERADMIN_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.removeItem(SUPERADMIN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures
  }
}

async function superAdminRequest(path, options = {}) {
  const session = getSuperAdminSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function request(path, options = {}) {
  const session = getAuthSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const storeMatch = path.match(/^\/api\/stores\/([^/?]+)/);
  const custSlug =
    options.customerSlug || (storeMatch ? decodeURIComponent(storeMatch[1]) : null);
  const custToken = custSlug
    ? getCustomerToken(custSlug)
    : path.startsWith('/api/wallet')
      ? getAnyCustomerToken()
      : null;
  if (custToken && !headers['X-Customer-Token']) {
    headers['X-Customer-Token'] = custToken;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const err = new Error(
      (typeof data === 'object' && data?.message) || `Request failed (${res.status})`
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  async getConfig() {
    return request('/api/config');
  },

  async getLoyaltyState(slug = 'teapost') {
    const res = await request(`/api/stores/${encodeURIComponent(slug)}/state`);
    return res.state;
  },

  async getCustomerWallet(phone, storeSlug = 'teapost') {
    const res = await request(`/api/wallet?phone=${encodeURIComponent(phone || '')}`, {
      customerSlug: storeSlug,
    });
    return res.cards || [];
  },

  async forgotPassword(email) {
    return request('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(payload) {
    return request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async signupStore(payload) {
    return request('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async ownerLogin(payload) {
    return request('/api/auth/owner-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async pinLogin(payload) {
    return request('/api/auth/pin-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async checkAuth() {
    return request('/api/auth/me');
  },

  async logout() {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setAuthSession(null);
  },

  async requestCustomerOtp(slug, phone) {
    return request(`/api/stores/${encodeURIComponent(slug)}/customers/request-otp`, {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  async loginCustomer(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/customers/login`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCustomer(slug, customerId, payload) {
    return request(
      `/api/stores/${encodeURIComponent(slug)}/customers/${encodeURIComponent(customerId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  async checkinCustomer(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/checkin`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async startNewCard(slug, customerId) {
    return request(`/api/stores/${encodeURIComponent(slug)}/cards/new`, {
      method: 'POST',
      body: JSON.stringify({ customerId }),
    });
  },

  async redeemReward(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/redemptions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async addStampStaff(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/stamps`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async undoStampStaff(slug, customerId) {
    return request(`/api/stores/${encodeURIComponent(slug)}/stamps/undo`, {
      method: 'POST',
      body: JSON.stringify({ customerId }),
    });
  },

  async generateCounterTokenStaff(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/counter-tokens`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyRedeemStaff(slug, code) {
    return request(`/api/stores/${encodeURIComponent(slug)}/redemptions/verify`, {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  async addRewardOwner(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/rewards`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateRewardOwner(slug, rewardId, payload) {
    return request(
      `/api/stores/${encodeURIComponent(slug)}/rewards/${encodeURIComponent(rewardId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  async removeRewardOwner(slug, rewardId) {
    return request(
      `/api/stores/${encodeURIComponent(slug)}/rewards/${encodeURIComponent(rewardId)}`,
      {
        method: 'DELETE',
      }
    );
  },

  async updateSettingsOwner(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async addMenuItemOwner(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/menu`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async removeMenuItemOwner(slug, itemId) {
    return request(
      `/api/stores/${encodeURIComponent(slug)}/menu/${encodeURIComponent(itemId)}`,
      {
        method: 'DELETE',
      }
    );
  },

  async updatePlanOwner(slug, payload) {
    return request(`/api/stores/${encodeURIComponent(slug)}/plan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getStorePayments(slug) {
    return request(`/api/stores/${encodeURIComponent(slug)}/payments`);
  },

  async createBillingOrder(payload) {
    return request('/api/billing/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async verifyBillingPayment(payload) {
    return request('/api/billing/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getOwnerStores() {
    return request('/api/owner/stores');
  },

  async createOwnerStore(payload) {
    return request('/api/owner/stores', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async downloadCustomersCsv(slug) {
    const session = getAuthSession();
    const res = await fetch(`/api/stores/${encodeURIComponent(slug)}/export.csv`, {
      headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || 'CSV export failed.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-customers.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async resetDemoState(slug = 'teapost') {
    try {
      const res = await request(`/api/stores/${encodeURIComponent(slug)}/reset`, {
        method: 'POST',
      });
      return res.state;
    } catch {
      const seed = createSeedState();
      return saveStateSync(seed);
    }
  },

  // Super Admin endpoints
  async superAdminLogin(payload) {
    const res = await superAdminRequest('/api/superadmin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setSuperAdminSession({ token: res.token, email: res.email, role: 'superadmin' });
    return res;
  },

  async superAdminMe() {
    return superAdminRequest('/api/superadmin/me');
  },

  async superAdminLogout() {
    try {
      await superAdminRequest('/api/superadmin/logout', { method: 'POST' });
    } catch {
      // Ignore network errors
    }
    setSuperAdminSession(null);
  },

  async superAdminGetStores() {
    return superAdminRequest('/api/superadmin/stores');
  },

  async superAdminGetCustomers() {
    return superAdminRequest('/api/superadmin/customers');
  },

  async superAdminDeleteCustomer(customerId) {
    return superAdminRequest(
      `/api/superadmin/customers/${encodeURIComponent(customerId)}`,
      { method: 'DELETE' }
    );
  },

  async superAdminUpdateStore(slug, payload) {
    return superAdminRequest(`/api/superadmin/stores/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async superAdminDeleteStore(slug) {
    return superAdminRequest(`/api/superadmin/stores/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
    });
  },

  async superAdminImpersonateStore(slug) {
    const res = await superAdminRequest(
      `/api/superadmin/stores/${encodeURIComponent(slug)}/impersonate`,
      { method: 'POST' }
    );
    setAuthSession({
      token: res.token,
      role: res.role,
      storeSlug: res.storeSlug,
      email: res.email,
      stores: res.stores || [],
      maxLocations: res.maxLocations ?? 1,
      locationsUsed: res.locationsUsed ?? 1,
      highestPlan: res.highestPlan || 'growth',
    });
    return res;
  },
};
