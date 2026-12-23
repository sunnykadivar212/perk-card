# Repeatly — Digital Stamp Card Web App

A mobile-first digital loyalty stamp card web application built with **React 18, Vite, Tailwind CSS, React Router v6, Framer Motion, QRCode.react, html5-qrcode, and canvas-confetti**.

Showcases a fictional neighborhood café demo: **Tea Post**.

> **Security notice:** The Admin PIN (`1234`) is for interactive demonstration only. Do not use client-side PIN gating in production.

---

## Screenshots (Placeholders)

- `docs/screenshots/landing-hero.png` — Marketing landing page with animated phone stamp mockup
- `docs/screenshots/stamp-card.png` — Customer stamp card (`1 of 15 Stamps`, milestone gifts at 10 & 15, Rewards/Menu tabs)
- `docs/screenshots/admin-dashboard.png` — Owner counter dashboard (Add Stamp, Verify Code, Store QR PNG export, Reward Editor)

---

## Setup

```bash
npm install
npm run dev      # Start local dev server (http://localhost:5173)
npm run lint     # Run linter (oxlint)
npm run build    # Production build to dist/
```

---

## Demo Credentials & Testing Live Sync

- **Admin URL:** `/admin`
- **Demo Staff PIN:** `1234`
- **Demo Store Code (for manual scan):** `TEAPOST-101`
- **Cross-tab Live Sync:**
  1. Open `/app/stamps` in Tab 1.
  2. Open `/admin` in Tab 2 and unlock with PIN `1234`.
  3. Keep `Aarav Mehta (+91 98765 43210)` selected and click **Stamp (+1)** (or stamp to 10 to trigger confetti + unlock modal).
  4. Tab 1 updates immediately via the browser `storage` event.

---

## Customizing Brand & Rewards

1. **Rename the product or adjust theme colors:** Edit [`src/config/brand.js`](src/config/brand.js) and CSS tokens in [`src/index.css`](src/index.css) / [`tailwind.config.js`](tailwind.config.js).
2. **Edit demo business, menu items, or default rewards:** Edit [`src/data/seed.js`](src/data/seed.js).
3. **Swap `localStorage` for a real API:** Replace the async functions inside [`src/services/api.js`](src/services/api.js) without changing UI components.

---

## Going to Production

To launch Repeatly for real merchants:

1. **Real Backend & Database:** Replace `src/services/api.js` with a PostgreSQL / Supabase / REST API storing businesses, customers, stamps, and single-use redemption tokens transactionally.
2. **Authentication:** Replace the demo PIN gate with proper merchant authentication (JWT / OAuth / Clerk / Supabase Auth) and role-based cashier permissions.
3. **SMS / WhatsApp OTP:** Verify customer phone numbers via WhatsApp Business API or SMS OTP so loyalty cards follow customers across devices.
4. **Per-Business Dynamic QR Codes:** Sign counter QR payloads with short-lived HMAC tokens or cashier-generated dynamic QR codes to prevent photo replay.
5. **Analytics & Messaging:** Track repeat visit intervals, redemption conversion rates, and trigger automated WhatsApp/email reminders before reward expiry.
