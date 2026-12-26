import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { applyThemeToDocument, DEFAULT_THEME } from '../config/theme';
import {
  api,
  getAuthSession,
  getCustomerToken,
  getMemberIdentity,
  getSavedCustomerId,
  loadStateSync,
  saveCustomerId,
  saveCustomerToken,
  saveMemberIdentity,
  saveStateSync,
  setAuthSession,
  STORAGE_KEY,
} from '../services/api';
import {
  generateCounterCode,
  generateRedeemCode,
  normalizePhone,
  normalizeStoreCode,
  parseQrPayload,
} from '../utils/codes';
import { isRewardExpired } from '../utils/dates';
import { openRazorpayCheckout } from '../utils/razorpay';
import { LoyaltyContext } from './contextObj';
import { ACTIONS, findActiveCustomer, loyaltyReducer } from './loyaltyReducer';

function extractStoreSlug(pathname = '') {
  const match = pathname.match(/^\/s\/([^/]+)/);
  return match ? decodeURIComponent(match[1]) : 'teapost';
}

export function LoyaltyProvider({ children }) {
  const location = useLocation();
  const storeSlug = extractStoreSlug(location.pathname);

  const [state, dispatch] = useReducer(loyaltyReducer, null, loadStateSync);
  const [backendOnline, setBackendOnline] = useState(false);
  const [loadedSlug, setLoadedSlug] = useState(null);
  const [storeNotFound, setStoreNotFound] = useState(false);
  const [authSession, setAuthState] = useState(() => getAuthSession());
  const [walletCards, setWalletCards] = useState([]);
  const [demoMode, setDemoMode] = useState(
    () => import.meta.env.VITE_DEMO_MODE !== 'false'
  );
  const [otpRequired, setOtpRequired] = useState(false);

  const customer = useMemo(() => findActiveCustomer(state), [state]);

  const prevCustomerRef = useRef({
    id: customer?.id,
    cycle: customer?.cardCycle || 1,
    stamps: customer?.stamps ?? 0,
  });
  const listenersRef = useRef(new Set());

  const applyServerState = useCallback(
    (serverState, preferredCustomerId) => {
      if (!serverState) return;
      const savedId = preferredCustomerId || getSavedCustomerId(storeSlug);
      const validSaved =
        savedId && serverState.customers?.some((c) => c.id === savedId);

      const merged = {
        ...serverState,
        activeCustomerId: validSaved
          ? savedId
          : serverState.customers?.[0]?.id || null,
      };
      if (merged.activeCustomerId) {
        saveCustomerId(storeSlug, merged.activeCustomerId);
      }
      dispatch({ type: ACTIONS.SYNC_FROM_STORAGE, payload: merged });
    },
    [storeSlug]
  );

  // Sync from backend when storeSlug changes + subscribe to SSE live updates
  useEffect(() => {
    let cancelled = false;

    const loadFromBackend = async () => {
      try {
        const serverState = await api.getLoyaltyState(storeSlug);
        if (cancelled) return;
        setBackendOnline(true);
        setStoreNotFound(false);

        const savedForStore = getSavedCustomerId(storeSlug);
        const savedCustToken = getCustomerToken(storeSlug);
        const identity = getMemberIdentity();
        if ((!savedForStore || !savedCustToken) && identity?.phone) {
          try {
            const joined = await api.loginCustomer(storeSlug, identity);
            if (!cancelled && joined?.customerId) {
              saveCustomerId(storeSlug, joined.customerId);
              if (joined.customerToken) {
                saveCustomerToken(storeSlug, joined.customerToken);
              }
              applyServerState(joined.state, joined.customerId);
              setLoadedSlug(storeSlug);
              return;
            }
          } catch {
            // Fall through to default state if auto-join fails
          }
        }

        applyServerState(serverState);
        setLoadedSlug(storeSlug);
      } catch (err) {
        if (cancelled) return;
        if (err.status === 404) {
          setBackendOnline(true);
          setStoreNotFound(true);
        } else {
          setBackendOnline(false);
          setStoreNotFound(false);
        }
        setLoadedSlug(storeSlug);
      }
    };

    loadFromBackend();

    let eventSource = null;
    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource(
        `/api/stores/${encodeURIComponent(storeSlug)}/events`
      );
      eventSource.addEventListener('store-update', () => {
        loadFromBackend();
      });
    }

    return () => {
      cancelled = true;
      if (eventSource) eventSource.close();
    };
  }, [storeSlug, applyServerState]);

  // Sync customer's multi-store wallet cards when signed-in customer or store state updates
  useEffect(() => {
    const phone = customer?.phone;
    if (!phone) return undefined;
    if (!backendOnline) {
      return undefined;
    }

    let cancelled = false;
    api
      .getCustomerWallet(phone, storeSlug)
      .then((cards) => {
        if (!cancelled) setWalletCards(cards);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [backendOnline, customer?.phone, state.updatedAt, storeSlug]);

  useEffect(() => {
    api
      .getConfig()
      .then((cfg) => {
        if (typeof cfg?.demoMode === 'boolean') {
          setDemoMode(cfg.demoMode);
        }
        if (typeof cfg?.otpRequired === 'boolean') {
          setOtpRequired(cfg.otpRequired);
        }
      })
      .catch(() => {});
  }, []);

  // Sync authSession whenever sessionStorage changes (e.g. SuperAdmin impersonate or logout)
  useEffect(() => {
    const syncAuth = () => setAuthState(getAuthSession());
    window.addEventListener('tapstamp-auth-changed', syncAuth);
    return () => window.removeEventListener('tapstamp-auth-changed', syncAuth);
  }, []);

  // Verify existing auth token against backend
  useEffect(() => {
    const current = getAuthSession();
    if (!current?.token) return;
    api
      .checkAuth()
      .then((res) => {
        if (res?.ok) {
          const next = {
            ...current,
            role: res.role,
            storeSlug: res.storeSlug,
            email: res.email,
            ...(res.role === 'owner'
              ? {
                  stores: res.stores || current.stores || [],
                  maxLocations: res.maxLocations ?? current.maxLocations ?? 1,
                  locationsUsed: res.locationsUsed ?? current.locationsUsed ?? 1,
                  highestPlan: res.highestPlan || current.highestPlan || 'growth',
                }
              : {}),
          };
          setAuthSession(next);
          setAuthState(next);
        }
      })
      .catch((err) => {
        if (err.status === 401) {
          setAuthSession(null);
          setAuthState(null);
        }
      });
  }, []);

  // Apply live store theme (or default Tea Post theme on platform pages)
  useEffect(() => {
    const isStoreSurface =
      location.pathname.startsWith('/app') ||
      location.pathname.startsWith('/admin') ||
      location.pathname.startsWith('/s/');
    const activeTheme = isStoreSurface
      ? state.business?.theme || DEFAULT_THEME
      : DEFAULT_THEME;
    applyThemeToDocument(activeTheme);
  }, [location.pathname, state.business?.theme]);

  // LocalStorage persistence for offline/teapost fallback
  useEffect(() => {
    if (storeSlug === 'teapost') {
      saveStateSync(state);
    }
  }, [state, storeSlug]);

  // Same-browser cross-tab fallback when backend is offline
  useEffect(() => {
    const handleStorage = (event) => {
      if (backendOnline || event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const nextState = JSON.parse(event.newValue);
        if (nextState && Array.isArray(nextState.customers)) {
          dispatch({ type: ACTIONS.SYNC_FROM_STORAGE, payload: nextState });
        }
      } catch {
        // Ignore malformed cross-tab data
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [backendOnline]);

  // Stamp celebration events
  useEffect(() => {
    const currentId = customer?.id;
    const currentCycle = customer?.cardCycle || 1;
    const currentStamps = customer?.stamps ?? 0;
    const prev = prevCustomerRef.current;

    const sameCustomer = prev.id === currentId;
    const rolledOver = sameCustomer && currentCycle > prev.cycle;
    const baselineStamps = rolledOver ? 0 : prev.stamps;

    if (sameCustomer && (currentStamps > baselineStamps || rolledOver)) {
      const newlyFilled = [];
      for (let s = baselineStamps + 1; s <= currentStamps; s += 1) {
        newlyFilled.push(s);
      }

      const newlyUnlocked = state.rewards.filter(
        (r) =>
          !isRewardExpired(r.expiry) &&
          baselineStamps < r.stampsRequired &&
          currentStamps >= r.stampsRequired
      );

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(20);
        } catch {
          // Ignore vibrate errors
        }
      }

      listenersRef.current.forEach((cb) =>
        cb({
          prevStamps: baselineStamps,
          currentStamps,
          newlyFilled,
          newlyUnlocked,
          rolledOver,
        })
      );
    }

    prevCustomerRef.current = {
      id: currentId,
      cycle: currentCycle,
      stamps: currentStamps,
    };
  }, [customer?.id, customer?.cardCycle, customer?.stamps, state.rewards]);

  const subscribeStampEvents = useCallback((cb) => {
    listenersRef.current.add(cb);
    return () => listenersRef.current.delete(cb);
  }, []);

  // Auth actions
  const signupStore = useCallback(async (payload) => {
    const res = await api.signupStore(payload);
    const session = {
      token: res.token,
      role: res.role,
      storeSlug: res.storeSlug,
      email: res.email,
      stores: res.stores || [],
      maxLocations: res.maxLocations ?? 1,
      locationsUsed: res.locationsUsed ?? 1,
      highestPlan: res.highestPlan || 'growth',
    };
    setAuthSession(session);
    setAuthState(session);
    return res;
  }, []);

  const loginWithPin = useCallback(
    async ({ pin, storeCode, slugOverride }) => {
      if (!backendOnline) {
        const expectedPin = state.business.pin || '1234';
        if (String(pin).trim() !== expectedPin) {
          throw new Error('Incorrect staff PIN.');
        }
        const session = {
          token: 'local-cashier',
          role: 'cashier',
          storeSlug,
        };
        setAuthSession(session);
        setAuthState(session);
        return session;
      }

      const res = await api.pinLogin({
        pin,
        storeSlug: slugOverride || (storeCode ? undefined : storeSlug),
        storeCode,
      });
      const session = {
        token: res.token,
        role: res.role,
        storeSlug: res.storeSlug,
        businessName: res.businessName,
      };
      setAuthSession(session);
      setAuthState(session);
      return session;
    },
    [backendOnline, state.business.pin, storeSlug]
  );

  const loginAsOwner = useCallback(
    async ({ email, password, slugOverride }) => {
      if (!backendOnline) {
        const session = {
          token: 'local-owner',
          role: 'owner',
          storeSlug,
          email,
        };
        setAuthSession(session);
        setAuthState(session);
        return session;
      }

      const res = await api.ownerLogin({
        email,
        password,
        storeSlug: slugOverride,
      });
      const session = {
        token: res.token,
        role: res.role,
        storeSlug: res.storeSlug,
        businessName: res.businessName,
        email: res.email,
        stores: res.stores || [],
        maxLocations: res.maxLocations ?? 1,
        locationsUsed: res.locationsUsed ?? 1,
        highestPlan: res.highestPlan || 'growth',
      };
      setAuthSession(session);
      setAuthState(session);
      return session;
    },
    [backendOnline, storeSlug]
  );

  const refreshOwnedStores = useCallback(async () => {
    const current = getAuthSession();
    if (!backendOnline || !current?.token || current.role !== 'owner') {
      return null;
    }
    const res = await api.getOwnerStores();
    const next = {
      ...current,
      stores: res.stores || [],
      maxLocations: res.maxLocations ?? 1,
      locationsUsed: res.locationsUsed ?? 1,
      highestPlan: res.highestPlan || 'growth',
    };
    setAuthSession(next);
    setAuthState(next);
    return res;
  }, [backendOnline]);

  const createOwnerStore = useCallback(
    async (payload) => {
      if (!backendOnline) {
        throw new Error('Adding multiple restaurants or cafés requires the backend server.');
      }
      const res = await api.createOwnerStore(payload);
      const current = getAuthSession();
      if (current?.token) {
        const next = {
          ...current,
          stores: res.stores || [],
          maxLocations: res.maxLocations ?? current.maxLocations ?? 1,
          locationsUsed: res.locationsUsed ?? current.locationsUsed ?? 1,
          highestPlan: res.highestPlan || current.highestPlan || 'pro',
        };
        setAuthSession(next);
        setAuthState(next);
      }
      return res;
    },
    [backendOnline]
  );

  const logoutStaff = useCallback(async () => {
    await api.logout();
    setAuthState(null);
  }, []);

  // Public Demo / Sandbox stamp (used on landing page DemoSection)
  const addStamp = useCallback((count = 1, note = 'Counter QR scan stamp') => {
    dispatch({ type: ACTIONS.ADD_STAMP, payload: { count, note } });
  }, []);

  // Customer actions
  const requestCustomerOtp = useCallback(
    async (phone) => {
      const clean = normalizePhone(phone);
      if (!clean || clean.length < 7) {
        return { ok: false, message: 'Enter a valid 10-digit phone number.' };
      }
      if (!backendOnline) {
        return { ok: false, message: 'OTP verification requires the backend server.' };
      }
      try {
        return await api.requestCustomerOtp(storeSlug, phone);
      } catch (err) {
        return { ok: false, message: err.message };
      }
    },
    [backendOnline, storeSlug]
  );

  const loginOrRegisterCustomer = useCallback(
    async ({ phone, name, otp }) => {
      const clean = normalizePhone(phone);
      if (!clean || clean.length < 7) {
        return { ok: false, message: 'Enter a valid 10-digit phone number.' };
      }

      if (backendOnline) {
        try {
          const res = await api.loginCustomer(storeSlug, { phone, name, otp });
          saveCustomerId(storeSlug, res.customerId);
          if (res.customerToken) {
            saveCustomerToken(storeSlug, res.customerToken);
          }
          applyServerState(res.state, res.customerId);
          const matched = res.state.customers.find((c) => c.id === res.customerId);
          saveMemberIdentity({
            phone: matched?.phone || phone,
            name: matched?.name || name,
          });
          return {
            ok: true,
            customerId: res.customerId,
            isNew: res.isNew,
            message: res.isNew
              ? 'Welcome! Your loyalty card is ready.'
              : `Welcome back, ${matched?.name || 'Member'}!`,
          };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }

      saveMemberIdentity({ phone, name });
      const existing = state.customers.find(
        (c) => normalizePhone(c.phone) === clean
      );
      dispatch({
        type: ACTIONS.LOGIN_OR_REGISTER_CUSTOMER,
        payload: { phone, name },
      });
      return {
        ok: true,
        isNew: !existing,
        message: existing
          ? `Welcome back, ${existing.name}!`
          : 'Welcome! Your loyalty card is ready.',
      };
    },
    [backendOnline, storeSlug, state.customers, applyServerState]
  );

  const updateProfile = useCallback(
    async (profile) => {
      dispatch({ type: ACTIONS.UPDATE_PROFILE, payload: profile });
      saveMemberIdentity({
        phone: profile?.phone || customer?.phone,
        name: profile?.name || customer?.name,
      });
      if (backendOnline && customer?.id) {
        try {
          const res = await api.updateCustomer(storeSlug, customer.id, profile);
          applyServerState(res.state, customer.id);
        } catch {
          // Local update already applied
        }
      }
    },
    [backendOnline, storeSlug, customer, applyServerState]
  );

  const startNewCard = useCallback(
    async (customerId) => {
      const targetId = customerId || customer?.id;
      if (backendOnline && targetId) {
        try {
          const res = await api.startNewCard(storeSlug, targetId);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.START_NEW_CARD, payload: { customerId: targetId } });
      return { ok: true };
    },
    [backendOnline, storeSlug, customer, applyServerState]
  );

  const claimCounterCheckin = useCallback(
    async (rawInput, customerIdOverride = null) => {
      const parsed = parseQrPayload(rawInput);
      const clean = normalizeStoreCode(parsed.value || rawInput);
      if (!clean) {
        return { ok: false, message: 'Please enter or scan a counter code.' };
      }

      if (parsed.storeSlug && parsed.storeSlug !== storeSlug) {
        const targetBase =
          parsed.storeSlug !== 'teapost'
            ? `/s/${encodeURIComponent(parsed.storeSlug)}`
            : '';
        return {
          ok: false,
          redirectTo: `${targetBase}/app/scan?code=${encodeURIComponent(clean)}`,
        };
      }

      const activeCustomerId = customerIdOverride || customer?.id;
      if (backendOnline) {
        if (!activeCustomerId) {
          return {
            ok: false,
            needsCustomer: true,
            pendingCode: clean,
            message: 'Enter your phone number to collect this stamp on your loyalty card.',
          };
        }
        try {
          const res = await api.checkinCustomer(storeSlug, {
            customerId: activeCustomerId,
            code: clean,
          });
          applyServerState(res.state, activeCustomerId);
          return res;
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }

      // Offline fallback
      const nowMs = Date.now();
      const tokens = state.counterTokens || [];
      const matchingToken = tokens.find((t) => t.code === clean);

      if (matchingToken) {
        if (matchingToken.used) {
          return {
            ok: false,
            message: 'This counter code was already used. Ask the cashier for a fresh one.',
          };
        }
        if (new Date(matchingToken.expiresAt).getTime() <= nowMs) {
          return {
            ok: false,
            message: 'This counter code expired. Ask the cashier for a fresh one.',
          };
        }
        const totalSlots = state.business.totalSlots || 15;
        const before = customer?.stamps ?? 0;
        const rolledOver = before >= totalSlots;
        const after = rolledOver
          ? Math.min(totalSlots, matchingToken.count)
          : Math.min(totalSlots, before + matchingToken.count);

        dispatch({
          type: ACTIONS.CLAIM_COUNTER_CHECKIN,
          payload: {
            code: clean,
            isToken: true,
            count: matchingToken.count,
            note: `Verified counter code (${clean})`,
          },
        });
        return {
          ok: true,
          added: matchingToken.count,
          stamps: after,
          total: totalSlots,
          rolledOver,
          message: rolledOver
            ? `Previous card completed! Started new card with ${after} of ${totalSlots} stamps.`
            : `+${matchingToken.count} stamp${matchingToken.count > 1 ? 's' : ''} added! Now ${after} of ${totalSlots}.`,
        };
      }

      const expected = normalizeStoreCode(state.business.storeCode || 'TEAPOST-101');
      const isStoreCode =
        clean === expected ||
        clean === normalizeStoreCode(state.business.shortName || 'TEA POST') ||
        clean.includes(expected);

      if (!isStoreCode) {
        return {
          ok: false,
          message: `Code "${clean}" didn't match this store. Ask the cashier for today's check-in code.`,
        };
      }

      const cooldownMins = Number(state.business.selfScanCooldownMinutes ?? 60);
      if (cooldownMins > 0 && customer?.lastSelfScanAt) {
        const elapsedMs = nowMs - new Date(customer.lastSelfScanAt).getTime();
        const cooldownMs = cooldownMins * 60 * 1000;
        if (elapsedMs < cooldownMs) {
          const waitMins = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 60000));
          return {
            ok: false,
            message: `Self check-in cooldown active (${waitMins}m left). Give your phone number to the cashier for instant stamping!`,
          };
        }
      }

      const totalSlots = state.business.totalSlots || 15;
      const before = customer?.stamps ?? 0;
      const rolledOver = before >= totalSlots;
      const after = rolledOver ? 1 : Math.min(totalSlots, before + 1);

      dispatch({
        type: ACTIONS.CLAIM_COUNTER_CHECKIN,
        payload: {
          code: clean,
          isToken: false,
          count: 1,
          note: `Store QR check-in (${clean})`,
        },
      });
      return {
        ok: true,
        added: 1,
        stamps: after,
        total: totalSlots,
        rolledOver,
        message: rolledOver
          ? `Card completed! Started new card at 1 of ${totalSlots} stamps.`
          : `Stamp added! ${after} of ${totalSlots} stamps.`,
      };
    },
    [backendOnline, storeSlug, customer, state.counterTokens, state.business, applyServerState]
  );

  const redeemReward = useCallback(
    (rewardId) => {
      const active = findActiveCustomer(state);
      const currentCycle = active?.cardCycle || 1;
      const existing = state.redemptions.find(
        (r) =>
          r.customerId === active?.id &&
          r.rewardId === rewardId &&
          (r.cardCycle || 1) === currentCycle
      );
      if (existing) return existing;

      const reward = state.rewards.find((r) => r.id === rewardId);
      if (!active || !reward) return null;
      if (isRewardExpired(reward.expiry) || active.stamps < reward.stampsRequired) {
        return null;
      }

      const code = generateRedeemCode();
      dispatch({ type: ACTIONS.REDEEM_REWARD, payload: { rewardId, code } });

      if (backendOnline) {
        api
          .redeemReward(storeSlug, { customerId: active.id, rewardId, code })
          .then((res) => applyServerState(res.state, active.id))
          .catch(() => {});
      }

      return {
        code,
        rewardId: reward.id,
        rewardLabel: reward.label,
        rewardTitle: reward.title,
        customerName: active.name,
        customerPhone: active.phone,
        cardCycle: currentCycle,
        redeemedAt: new Date().toISOString(),
        verified: false,
      };
    },
    [state, backendOnline, storeSlug, applyServerState]
  );

  // Staff actions (Cashier or Owner)
  const addStampForPhone = useCallback(
    async (payload) => {
      if (backendOnline) {
        try {
          const res = await api.addStampStaff(storeSlug, payload);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.ADD_STAMP_FOR_PHONE, payload });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const undoLastStamp = useCallback(
    async (customerId) => {
      if (backendOnline) {
        try {
          const res = await api.undoStampStaff(storeSlug, customerId);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.UNDO_LAST_STAMP, payload: { customerId } });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const generateCounterToken = useCallback(
    async (count = 1, ttlMinutes = 5) => {
      if (backendOnline) {
        const res = await api.generateCounterTokenStaff(storeSlug, {
          count,
          ttlMinutes,
        });
        applyServerState(res.state);
        return res.code;
      }
      const code = generateCounterCode();
      dispatch({
        type: ACTIONS.GENERATE_COUNTER_TOKEN,
        payload: { code, count, ttlMinutes },
      });
      return code;
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const verifyRedeemCode = useCallback(
    async (rawInput) => {
      const parsed = parseQrPayload(rawInput);
      const normalized = String(
        parsed.type === 'redeem_code' ? parsed.value : rawInput || ''
      )
        .trim()
        .toUpperCase();

      if (backendOnline) {
        try {
          const res = await api.verifyRedeemStaff(storeSlug, normalized);
          applyServerState(res.state);
          return res;
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }

      const match = state.redemptions.find((r) => r.code === normalized);
      if (!match) {
        return {
          ok: false,
          message: 'Code not found. Ask customer to check their reward screen.',
        };
      }
      if (match.verified) {
        return {
          ok: false,
          message: `Code ${normalized} was already verified.`,
          redemption: match,
        };
      }
      dispatch({ type: ACTIONS.VERIFY_REDEEM_CODE, payload: normalized });
      return {
        ok: true,
        message: `Verified ${match.rewardLabel} for ${match.customerName}!`,
        redemption: { ...match, verified: true },
      };
    },
    [backendOnline, storeSlug, state.redemptions, applyServerState]
  );

  // Owner-only actions
  const addReward = useCallback(
    async (reward) => {
      if (backendOnline) {
        try {
          const res = await api.addRewardOwner(storeSlug, reward);
          applyServerState(res.state);
          return { ok: true, reward: res.reward };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      const localReward = {
        id: `r-${Date.now()}`,
        stampsRequired: Math.max(1, Number(reward.stampsRequired || 5)),
        label: String(reward.label || '15% OFF').trim(),
        title: String(reward.title || 'Special Loyalty Reward').trim(),
        color: reward.color === 'amber' ? 'amber' : 'brand',
        expiry: reward.expiry || '2026-12-31',
      };
      dispatch({ type: ACTIONS.ADD_REWARD, payload: localReward });
      return { ok: true, reward: localReward };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const updateReward = useCallback(
    async (reward) => {
      if (backendOnline) {
        try {
          const res = await api.updateRewardOwner(storeSlug, reward.id, reward);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.UPDATE_REWARD, payload: reward });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const removeReward = useCallback(
    async (rewardId) => {
      if (backendOnline) {
        try {
          const res = await api.removeRewardOwner(storeSlug, rewardId);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.REMOVE_REWARD, payload: rewardId });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const updateBusinessSettings = useCallback(
    async (patch) => {
      if (backendOnline) {
        try {
          const res = await api.updateSettingsOwner(storeSlug, patch);
          applyServerState(res.state);
          refreshOwnedStores().catch(() => {});
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.UPDATE_BUSINESS_SETTINGS, payload: patch });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState, refreshOwnedStores]
  );

  const addMenuItem = useCallback(
    async (item) => {
      if (backendOnline) {
        try {
          const res = await api.addMenuItemOwner(storeSlug, item);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.ADD_MENU_ITEM, payload: item });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const removeMenuItem = useCallback(
    async (id) => {
      if (backendOnline) {
        try {
          const res = await api.removeMenuItemOwner(storeSlug, id);
          applyServerState(res.state);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }
      dispatch({ type: ACTIONS.REMOVE_MENU_ITEM, payload: id });
      return { ok: true };
    },
    [backendOnline, storeSlug, applyServerState]
  );

  const payAndActivatePlan = useCallback(
    async ({ plan, billingCycle = 'yearly', slugOverride } = {}) => {
      if (!backendOnline) {
        return { ok: false, message: 'Payments require backend connection.' };
      }
      const targetSlug = slugOverride || storeSlug;
      if (plan === 'trial') {
        try {
          const res = await api.updatePlanOwner(targetSlug, { plan: 'trial', billingCycle });
          applyServerState(res.state);
          refreshOwnedStores().catch(() => {});
          return { ok: true, message: 'Switched to Free Trial plan.' };
        } catch (err) {
          return {
            ok: false,
            otpRequired: Boolean(err.data?.otpRequired),
            message: err.message,
          };
        }
      }

      try {
        const order = await api.createBillingOrder({
          storeSlug: targetSlug,
          plan,
          billingCycle,
        });
        const paymentResponse = await openRazorpayCheckout(order);
        const verified = await api.verifyBillingPayment({
          storeSlug: targetSlug,
          ...paymentResponse,
        });
        if (verified.state && targetSlug === storeSlug) {
          applyServerState(verified.state);
        }
        const current = getAuthSession();
        if (current?.token && verified.stores) {
          const next = {
            ...current,
            stores: verified.stores,
            maxLocations: verified.maxLocations ?? current.maxLocations,
            locationsUsed: verified.locationsUsed ?? current.locationsUsed,
            highestPlan: verified.highestPlan || current.highestPlan,
          };
          setAuthSession(next);
          setAuthState(next);
        }
        return {
          ok: true,
          message: verified.message || `Activated ${plan} plan!`,
          verified,
        };
      } catch (err) {
        return {
          ok: false,
          cancelled: Boolean(err.cancelled),
          message: err.message || 'Payment could not be completed.',
        };
      }
    },
    [backendOnline, storeSlug, applyServerState, refreshOwnedStores]
  );

  const changePlan = useCallback(
    async ({ plan, billingCycle }) => payAndActivatePlan({ plan, billingCycle }),
    [payAndActivatePlan]
  );

  const getStorePayments = useCallback(async () => {
    if (!backendOnline) return { payments: [], razorpayConfigured: false };
    return api.getStorePayments(storeSlug);
  }, [backendOnline, storeSlug]);

  const downloadCsv = useCallback(async () => {
    if (backendOnline) {
      await api.downloadCustomersCsv(storeSlug);
    }
  }, [backendOnline, storeSlug]);

  const setActiveCustomer = useCallback(
    (customerId) => {
      saveCustomerId(storeSlug, customerId);
      dispatch({ type: ACTIONS.SET_ACTIVE_CUSTOMER, payload: customerId });
    },
    [storeSlug]
  );

  const resetDemo = useCallback(async () => {
    const nextState = await api.resetDemoState(storeSlug);
    applyServerState(nextState);
  }, [storeSlug, applyServerState]);

  const storeReady = loadedSlug === storeSlug;
  const ownedStores = useMemo(
    () => (authSession?.role === 'owner' ? authSession?.stores || [] : []),
    [authSession]
  );
  const ownerOwnsStore =
    authSession?.role === 'owner' &&
    (authSession?.storeSlug === storeSlug ||
      ownedStores.some((s) => s.slug === storeSlug));
  const isOwnerForStore = Boolean(authSession?.token) && ownerOwnsStore;
  const isStaffForStore =
    isOwnerForStore ||
    (Boolean(authSession?.token) && authSession?.storeSlug === storeSlug);
  const maxLocations = authSession?.maxLocations ?? 1;
  const locationsUsed = ownedStores.length || (isOwnerForStore ? 1 : 0);

  const value = useMemo(
    () => ({
      state,
      storeSlug,
      storeReady,
      backendOnline,
      demoMode,
      otpRequired,
      storeNotFound,
      authSession,
      isStaff: isStaffForStore,
      isOwner: isOwnerForStore,
      ownedStores,
      maxLocations,
      locationsUsed,
      business: state.business,
      rewards: state.rewards,
      customers: state.customers,
      customer,
      walletCards,
      redemptions: state.redemptions,
      counterTokens: state.counterTokens || [],
      lastStampAction: state.lastStampAction || null,
      signupStore,
      loginWithPin,
      loginAsOwner,
      logoutStaff,
      refreshOwnedStores,
      createOwnerStore,
      addStamp,
      addStampForPhone,
      undoLastStamp,
      startNewCard,
      requestCustomerOtp,
      loginOrRegisterCustomer,
      generateCounterToken,
      claimCounterCheckin,
      redeemReward,
      verifyRedeemCode,
      addReward,
      updateReward,
      removeReward,
      updateProfile,
      setActiveCustomer,
      updateBusinessSettings,
      addMenuItem,
      removeMenuItem,
      changePlan,
      payAndActivatePlan,
      getStorePayments,
      downloadCsv,
      resetDemo,
      subscribeStampEvents,
    }),
    [
      state,
      storeSlug,
      storeReady,
      backendOnline,
      demoMode,
      otpRequired,
      storeNotFound,
      authSession,
      isStaffForStore,
      isOwnerForStore,
      ownedStores,
      maxLocations,
      locationsUsed,
      customer,
      walletCards,
      signupStore,
      loginWithPin,
      loginAsOwner,
      logoutStaff,
      refreshOwnedStores,
      createOwnerStore,
      addStamp,
      addStampForPhone,
      undoLastStamp,
      startNewCard,
      requestCustomerOtp,
      loginOrRegisterCustomer,
      generateCounterToken,
      claimCounterCheckin,
      redeemReward,
      verifyRedeemCode,
      addReward,
      updateReward,
      removeReward,
      updateProfile,
      setActiveCustomer,
      updateBusinessSettings,
      addMenuItem,
      removeMenuItem,
      changePlan,
      payAndActivatePlan,
      getStorePayments,
      downloadCsv,
      resetDemo,
      subscribeStampEvents,
    ]
  );

  return <LoyaltyContext.Provider value={value}>{children}</LoyaltyContext.Provider>;
}
