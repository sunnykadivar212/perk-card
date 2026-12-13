import { createSeedState } from '../services/api';
import {
  formatPhoneDisplay,
  generateCounterCode,
  generateRedeemCode,
  normalizePhone,
  normalizeStoreCode,
} from '../utils/codes';
import { isRewardExpired } from '../utils/dates';
import { formatCurrency } from '../utils/format';

export const ACTIONS = {
  ADD_STAMP: 'ADD_STAMP',
  ADD_STAMP_FOR_PHONE: 'ADD_STAMP_FOR_PHONE',
  UNDO_LAST_STAMP: 'UNDO_LAST_STAMP',
  START_NEW_CARD: 'START_NEW_CARD',
  LOGIN_OR_REGISTER_CUSTOMER: 'LOGIN_OR_REGISTER_CUSTOMER',
  REDEEM_REWARD: 'REDEEM_REWARD',
  VERIFY_REDEEM_CODE: 'VERIFY_REDEEM_CODE',
  GENERATE_COUNTER_TOKEN: 'GENERATE_COUNTER_TOKEN',
  CLAIM_COUNTER_CHECKIN: 'CLAIM_COUNTER_CHECKIN',
  ADD_REWARD: 'ADD_REWARD',
  UPDATE_REWARD: 'UPDATE_REWARD',
  REMOVE_REWARD: 'REMOVE_REWARD',
  UPDATE_PROFILE: 'UPDATE_PROFILE',
  SET_ACTIVE_CUSTOMER: 'SET_ACTIVE_CUSTOMER',
  UPDATE_BUSINESS_SETTINGS: 'UPDATE_BUSINESS_SETTINGS',
  ADD_MENU_ITEM: 'ADD_MENU_ITEM',
  UPDATE_MENU_ITEM: 'UPDATE_MENU_ITEM',
  REMOVE_MENU_ITEM: 'REMOVE_MENU_ITEM',
  SYNC_FROM_STORAGE: 'SYNC_FROM_STORAGE',
  RESET_DEMO: 'RESET_DEMO',
};

export function findActiveCustomer(state) {
  return (
    state.customers.find((c) => c.id === state.activeCustomerId) ||
    state.customers[0] ||
    null
  );
}

/**
 * Shared helper that applies stamps to a customer, rolling over to a fresh card
 * cycle if their current card is already full so paid stamps are never lost.
 */
function applyStampsToCustomer(
  customer,
  stampCount,
  maxSlots,
  note,
  now,
  extraFields = {}
) {
  const prevCycle = customer.cardCycle || 1;
  const prevCompleted = customer.cardsCompleted || 0;
  const isAlreadyFull = customer.stamps >= maxSlots;

  const nextCycle = isAlreadyFull ? prevCycle + 1 : prevCycle;
  const nextCompleted = isAlreadyFull ? prevCompleted + 1 : prevCompleted;
  const baseStamps = isAlreadyFull ? 0 : customer.stamps;
  const nextStamps = Math.min(maxSlots, baseStamps + stampCount);
  const added = isAlreadyFull ? nextStamps : nextStamps - customer.stamps;

  const historyId = `hist-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const finalNote = isAlreadyFull
    ? `${note} · Completed Card #${prevCycle}, started Card #${nextCycle}`
    : note;

  const entry = {
    id: historyId,
    date: now,
    type: 'stamp',
    count: added,
    note: finalNote,
  };

  const snapshot = {
    customerId: customer.id,
    customerName: customer.name,
    countAdded: added,
    prevStamps: customer.stamps,
    prevVisits: customer.visits || 0,
    prevTotalStampsEarned: customer.totalStampsEarned ?? customer.stamps,
    prevCardCycle: prevCycle,
    prevCardsCompleted: prevCompleted,
    prevLastSelfScanAt: customer.lastSelfScanAt || null,
    historyEntryId: historyId,
    createdAt: now,
  };

  const updatedCustomer = {
    ...customer,
    ...extraFields,
    stamps: nextStamps,
    visits: (customer.visits || 0) + 1,
    totalStampsEarned: (customer.totalStampsEarned ?? customer.stamps) + added,
    cardCycle: nextCycle,
    cardsCompleted: nextCompleted,
    history: [entry, ...(customer.history || [])],
  };

  return { updatedCustomer, snapshot };
}

/**
 * Pure reducer — unit-testable state transitions for stamps, rewards, and redemptions.
 */
export function loyaltyReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SYNC_FROM_STORAGE:
      return action.payload;

    case ACTIONS.RESET_DEMO:
      return createSeedState();

    case ACTIONS.SET_ACTIVE_CUSTOMER: {
      const exists = state.customers.some((c) => c.id === action.payload);
      if (!exists) return state;
      return { ...state, activeCustomerId: action.payload };
    }

    case ACTIONS.LOGIN_OR_REGISTER_CUSTOMER: {
      const { phone, name } = action.payload || {};
      const cleanTarget = normalizePhone(phone);
      if (!cleanTarget || cleanTarget.length < 7) return state;

      const existing = state.customers.find(
        (c) => normalizePhone(c.phone) === cleanTarget
      );

      if (existing) {
        const trimmedName = name?.trim();
        const shouldUpgradeGuestName =
          trimmedName && existing.name.startsWith('Guest ');
        const updatedCustomers = shouldUpgradeGuestName
          ? state.customers.map((c) =>
              c.id === existing.id ? { ...c, name: trimmedName } : c
            )
          : state.customers;

        return {
          ...state,
          customers: updatedCustomers,
          activeCustomerId: existing.id,
        };
      }

      const now = new Date().toISOString();
      const newCustomer = {
        id: `cust-${Date.now()}`,
        name: name?.trim() || `Member ${cleanTarget.slice(-4)}`,
        phone: formatPhoneDisplay(phone),
        stamps: 0,
        visits: 0,
        totalStampsEarned: 0,
        cardCycle: 1,
        cardsCompleted: 0,
        lastSelfScanAt: null,
        joinedAt: now,
        history: [],
      };

      return {
        ...state,
        customers: [newCustomer, ...state.customers],
        activeCustomerId: newCustomer.id,
      };
    }

    case ACTIONS.UPDATE_PROFILE: {
      const { name, phone } = action.payload;
      return {
        ...state,
        customers: state.customers.map((c) =>
          c.id === state.activeCustomerId
            ? {
                ...c,
                name: name?.trim() || c.name,
                phone: phone?.trim() || c.phone,
              }
            : c
        ),
      };
    }

    case ACTIONS.ADD_STAMP: {
      const count = Math.max(1, Number(action.payload?.count || 1));
      const note = action.payload?.note || 'Counter QR scan stamp';
      const maxSlots = state.business.totalSlots || 15;
      const now = new Date().toISOString();
      let snapshot = state.lastStampAction;

      const customers = state.customers.map((c) => {
        if (c.id !== state.activeCustomerId) return c;
        const result = applyStampsToCustomer(c, count, maxSlots, note, now);
        snapshot = result.snapshot;
        return result.updatedCustomer;
      });

      return {
        ...state,
        customers,
        lastStampAction: snapshot,
      };
    }

    case ACTIONS.ADD_STAMP_FOR_PHONE: {
      const { phone, count = 1, billAmount, name } = action.payload;
      const cleanTarget = normalizePhone(phone);
      if (!cleanTarget) return state;

      const stampCount = Math.max(1, Number(count));
      const maxSlots = state.business.totalSlots || 15;
      const now = new Date().toISOString();
      const noteParts = [`Counter stamp (+${stampCount})`];
      if (billAmount && Number(billAmount) > 0) {
        noteParts.push(`Bill ${formatCurrency(billAmount)}`);
      }
      const note = noteParts.join(' · ');

      const existingIdx = state.customers.findIndex(
        (c) => normalizePhone(c.phone) === cleanTarget
      );

      if (existingIdx >= 0) {
        let snapshot = state.lastStampAction;
        const updatedCustomers = state.customers.map((c, idx) => {
          if (idx !== existingIdx) return c;
          const result = applyStampsToCustomer(c, stampCount, maxSlots, note, now);
          snapshot = result.snapshot;
          return result.updatedCustomer;
        });
        return {
          ...state,
          customers: updatedCustomers,
          lastStampAction: snapshot,
        };
      }

      const initialStamps = Math.min(maxSlots, stampCount);
      const historyId = `hist-${Date.now()}`;
      const newCustomer = {
        id: `cust-${Date.now()}`,
        name: name?.trim() || `Guest ${cleanTarget.slice(-4)}`,
        phone: formatPhoneDisplay(phone),
        stamps: initialStamps,
        visits: 1,
        totalStampsEarned: initialStamps,
        cardCycle: 1,
        cardsCompleted: 0,
        lastSelfScanAt: null,
        joinedAt: now,
        history: [
          {
            id: historyId,
            date: now,
            type: 'stamp',
            count: initialStamps,
            note,
          },
        ],
      };

      return {
        ...state,
        customers: [newCustomer, ...state.customers],
        lastStampAction: {
          customerId: newCustomer.id,
          customerName: newCustomer.name,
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
        },
      };
    }

    case ACTIONS.UNDO_LAST_STAMP: {
      const targetId = action.payload?.customerId;
      const snap = state.lastStampAction;

      if (snap && (!targetId || snap.customerId === targetId)) {
        if (snap.createdNewCustomer) {
          return {
            ...state,
            customers: state.customers.filter((c) => c.id !== snap.customerId),
            lastStampAction: null,
          };
        }

        return {
          ...state,
          customers: state.customers.map((c) =>
            c.id === snap.customerId
              ? {
                  ...c,
                  stamps: snap.prevStamps,
                  visits: snap.prevVisits,
                  totalStampsEarned: snap.prevTotalStampsEarned,
                  cardCycle: snap.prevCardCycle,
                  cardsCompleted: snap.prevCardsCompleted,
                  lastSelfScanAt: snap.prevLastSelfScanAt,
                  history: (c.history || []).filter(
                    (h) => h.id !== snap.historyEntryId
                  ),
                }
              : c
          ),
          lastStampAction: null,
        };
      }

      if (!targetId) return state;

      // Fallback manual -1 adjustment from CustomerTable
      const now = new Date().toISOString();
      return {
        ...state,
        customers: state.customers.map((c) => {
          if (c.id !== targetId || c.stamps <= 0) return c;
          const entry = {
            id: `hist-${Date.now()}`,
            date: now,
            type: 'adjust',
            count: -1,
            note: 'Cashier adjustment (-1 stamp)',
          };
          return {
            ...c,
            stamps: Math.max(0, c.stamps - 1),
            totalStampsEarned: Math.max(
              0,
              (c.totalStampsEarned ?? c.stamps) - 1
            ),
            history: [entry, ...(c.history || [])],
          };
        }),
      };
    }

    case ACTIONS.START_NEW_CARD: {
      const targetId = action.payload?.customerId || state.activeCustomerId;
      const now = new Date().toISOString();
      return {
        ...state,
        customers: state.customers.map((c) => {
          if (c.id !== targetId) return c;
          const prevCycle = c.cardCycle || 1;
          const nextCycle = prevCycle + 1;
          const entry = {
            id: `hist-${Date.now()}`,
            date: now,
            type: 'card_reset',
            count: 0,
            note: `Completed Card #${prevCycle} — Started Card #${nextCycle}`,
          };
          return {
            ...c,
            stamps: 0,
            cardCycle: nextCycle,
            cardsCompleted: (c.cardsCompleted || 0) + 1,
            history: [entry, ...(c.history || [])],
          };
        }),
      };
    }

    case ACTIONS.GENERATE_COUNTER_TOKEN: {
      const count = Math.max(1, Number(action.payload?.count || 1));
      const ttlMs = (Number(action.payload?.ttlMinutes) || 5) * 60 * 1000;
      const nowMs = Date.now();
      const code = action.payload?.code || generateCounterCode();
      const token = {
        code,
        count,
        createdAt: new Date(nowMs).toISOString(),
        expiresAt: new Date(nowMs + ttlMs).toISOString(),
        used: false,
      };
      const activeTokens = (state.counterTokens || []).filter(
        (t) => !t.used && new Date(t.expiresAt).getTime() > nowMs
      );
      return {
        ...state,
        counterTokens: [token, ...activeTokens].slice(0, 8),
      };
    }

    case ACTIONS.CLAIM_COUNTER_CHECKIN: {
      const { code, isToken, count = 1, note } = action.payload || {};
      const cleanCode = normalizeStoreCode(code);
      const maxSlots = state.business.totalSlots || 15;
      const now = new Date().toISOString();
      let snapshot = state.lastStampAction;

      const customers = state.customers.map((c) => {
        if (c.id !== state.activeCustomerId) return c;
        const result = applyStampsToCustomer(
          c,
          count,
          maxSlots,
          note || `Counter check-in (${cleanCode})`,
          now,
          isToken ? {} : { lastSelfScanAt: now }
        );
        snapshot = result.snapshot;
        return result.updatedCustomer;
      });

      const counterTokens = isToken
        ? (state.counterTokens || []).map((t) =>
            t.code === cleanCode
              ? { ...t, used: true, usedAt: now, usedByCustomerId: state.activeCustomerId }
              : t
          )
        : state.counterTokens || [];

      return {
        ...state,
        customers,
        counterTokens,
        lastStampAction: snapshot,
      };
    }

    case ACTIONS.REDEEM_REWARD: {
      const { rewardId, code } = action.payload;
      const customer = findActiveCustomer(state);
      const reward = state.rewards.find((r) => r.id === rewardId);
      if (!customer || !reward) return state;
      if (isRewardExpired(reward.expiry)) return state;
      if (customer.stamps < reward.stampsRequired) return state;

      const currentCycle = customer.cardCycle || 1;
      const alreadyRedeemed = state.redemptions.some(
        (red) =>
          red.customerId === customer.id &&
          red.rewardId === reward.id &&
          (red.cardCycle || 1) === currentCycle
      );
      if (alreadyRedeemed) return state;

      const now = new Date().toISOString();
      const redemption = {
        id: `red-${Date.now()}`,
        code: code || generateRedeemCode(),
        rewardId: reward.id,
        rewardLabel: reward.label,
        rewardTitle: reward.title,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        cardCycle: currentCycle,
        redeemedAt: now,
        verified: false,
        verifiedAt: null,
      };

      const historyEntry = {
        id: `hist-${Date.now() + 1}`,
        date: now,
        type: 'redeem',
        count: 0,
        note: `Redeemed ${reward.label} (Code: ${redemption.code})`,
      };

      return {
        ...state,
        redemptions: [redemption, ...state.redemptions],
        customers: state.customers.map((c) =>
          c.id === customer.id
            ? { ...c, history: [historyEntry, ...(c.history || [])] }
            : c
        ),
      };
    }

    case ACTIONS.VERIFY_REDEEM_CODE: {
      const code = String(action.payload || '').trim().toUpperCase();
      if (!code) return state;
      const now = new Date().toISOString();
      return {
        ...state,
        redemptions: state.redemptions.map((r) =>
          r.code === code ? { ...r, verified: true, verifiedAt: now } : r
        ),
      };
    }

    case ACTIONS.ADD_REWARD: {
      const newReward = {
        id: `r-${Date.now()}`,
        stampsRequired: Math.max(1, Number(action.payload.stampsRequired || 5)),
        label: String(action.payload.label || '15% OFF').trim(),
        title: String(action.payload.title || 'Special Loyalty Reward').trim(),
        color: action.payload.color === 'amber' ? 'amber' : 'brand',
        expiry: action.payload.expiry || '2026-12-31',
      };
      const rewards = [...state.rewards, newReward].sort(
        (a, b) => a.stampsRequired - b.stampsRequired
      );
      return { ...state, rewards };
    }

    case ACTIONS.UPDATE_REWARD: {
      const updated = action.payload;
      const rewards = state.rewards
        .map((r) => (r.id === updated.id ? { ...r, ...updated } : r))
        .sort((a, b) => a.stampsRequired - b.stampsRequired);
      return { ...state, rewards };
    }

    case ACTIONS.REMOVE_REWARD: {
      return {
        ...state,
        rewards: state.rewards.filter((r) => r.id !== action.payload),
      };
    }

    case ACTIONS.UPDATE_BUSINESS_SETTINGS: {
      const patch = action.payload || {};
      const nextTotalSlots =
        patch.totalSlots !== undefined
          ? Math.min(30, Math.max(4, Number(patch.totalSlots) || 15))
          : state.business.totalSlots;

      return {
        ...state,
        business: {
          ...state.business,
          ...patch,
          totalSlots: nextTotalSlots,
          storeCode:
            patch.storeCode !== undefined
              ? normalizeStoreCode(patch.storeCode) || state.business.storeCode
              : state.business.storeCode,
          amountPerStamp:
            patch.amountPerStamp !== undefined
              ? Math.max(0, Number(patch.amountPerStamp) || 0)
              : state.business.amountPerStamp,
          selfScanCooldownMinutes:
            patch.selfScanCooldownMinutes !== undefined
              ? Math.max(0, Number(patch.selfScanCooldownMinutes) || 0)
              : state.business.selfScanCooldownMinutes,
        },
      };
    }

    case ACTIONS.ADD_MENU_ITEM: {
      const item = action.payload || {};
      if (!item.name?.trim()) return state;
      const newItem = {
        id: `m-${Date.now()}`,
        name: item.name.trim(),
        price: Math.max(0, Number(item.price) || 0),
        category: item.category?.trim() || 'Coffee',
        veg: item.veg !== false,
        description: item.description?.trim() || '',
      };
      return {
        ...state,
        business: {
          ...state.business,
          menu: [newItem, ...(state.business.menu || [])],
        },
      };
    }

    case ACTIONS.UPDATE_MENU_ITEM: {
      const updated = action.payload;
      return {
        ...state,
        business: {
          ...state.business,
          menu: (state.business.menu || []).map((m) =>
            m.id === updated.id ? { ...m, ...updated } : m
          ),
        },
      };
    }

    case ACTIONS.REMOVE_MENU_ITEM: {
      return {
        ...state,
        business: {
          ...state.business,
          menu: (state.business.menu || []).filter((m) => m.id !== action.payload),
        },
      };
    }

    default:
      return state;
  }
}
