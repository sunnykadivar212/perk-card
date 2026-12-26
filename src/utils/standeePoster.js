import { BRAND } from '../config/brand';
import { resolveThemeTokens } from '../config/theme';
import { isRewardExpired } from './dates';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getActiveMilestones(rewards = []) {
  return rewards
    .filter((r) => !isRewardExpired(r.expiry))
    .sort((a, b) => a.stampsRequired - b.stampsRequired)
    .slice(0, 3);
}

/**
 * Render and download a print-ready 1080x1520 PNG standee poster containing
 * store branding, scan instructions, store code, stamp rules, and reward milestones.
 */
export function downloadStandeePng({
  sourceCanvas,
  business,
  rewards = [],
  focusReward = null,
}) {
  if (!sourceCanvas) return false;

  const width = 1080;
  const height = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const tokens = resolveThemeTokens(business?.theme);
  const storeName = business?.name || 'Tea Post';
  const address = business?.address || '';
  const storeCode = business?.storeCode || 'TEAPOST-101';
  const totalSlots = business?.totalSlots || 15;
  const amountPerStamp = Number(business?.amountPerStamp || 0);
  const activeRewards = focusReward ? [focusReward] : getActiveMilestones(rewards);

  // Background
  ctx.fillStyle = tokens.bg;
  ctx.fillRect(0, 0, width, height);

  // Outer poster frame
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 44);
  ctx.fillStyle = tokens.card;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = tokens.line;
  ctx.stroke();

  // Branded top banner
  ctx.save();
  drawRoundedRect(ctx, 44, 44, width - 88, 300, 44);
  ctx.clip();
  const grad = ctx.createLinearGradient(44, 44, width - 44, 344);
  grad.addColorStop(0, tokens.brandDeep);
  grad.addColorStop(0.55, tokens.brand);
  grad.addColorStop(1, tokens.brandRich);
  ctx.fillStyle = grad;
  ctx.fillRect(44, 44, width - 88, 300);
  ctx.restore();

  // Pill label
  drawRoundedRect(ctx, width / 2 - 175, 90, 350, 48, 24);
  ctx.fillStyle = tokens.accent;
  ctx.fill();
  ctx.fillStyle = '#111612';
  ctx.font = '700 21px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DIGITAL LOYALTY CARD', width / 2, 114);

  // Store name & address
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px Poppins, Inter, system-ui, sans-serif';
  ctx.fillText(storeName, width / 2, 206);

  if (address) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '500 25px Inter, system-ui, sans-serif';
    ctx.fillText(address, width / 2, 272);
  }

  // Hero headline
  ctx.fillStyle = tokens.ink;
  ctx.font = '700 40px Poppins, Inter, system-ui, sans-serif';
  ctx.fillText(
    focusReward
      ? `Visit ${focusReward.stampsRequired} Times → ${focusReward.label}`
      : 'Scan to Collect Stamps & Earn Rewards',
    width / 2,
    412
  );

  ctx.fillStyle = tokens.muted;
  ctx.font = '500 24px Inter, system-ui, sans-serif';
  ctx.fillText(
    focusReward?.title || 'Point your phone camera below — no app download needed',
    width / 2,
    460
  );

  // White QR container (always pure white for reliable camera scanning)
  const qrBoxSize = 480;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 512;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = tokens.accent;
  ctx.stroke();

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sourceCanvas,
    qrBoxX + 36,
    qrBoxY + 36,
    qrBoxSize - 72,
    qrBoxSize - 72
  );
  ctx.imageSmoothingEnabled = true;

  // Store code & card rules bar
  const infoY = 1038;
  drawRoundedRect(ctx, 110, infoY, width - 220, 112, 24);
  ctx.fillStyle = tokens.surface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = tokens.line;
  ctx.stroke();

  ctx.fillStyle = tokens.muted;
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText('MANUAL STORE CODE', width / 2 - 210, infoY + 36);
  ctx.fillText('STAMP CARD RULE', width / 2 + 210, infoY + 36);

  ctx.fillStyle = tokens.accent;
  ctx.font = '800 32px monospace';
  ctx.fillText(storeCode, width / 2 - 210, infoY + 76);

  ctx.fillStyle = tokens.ink;
  ctx.font = '700 26px Inter, system-ui, sans-serif';
  const ruleText =
    amountPerStamp > 0
      ? `${totalSlots} Stamps · ${BRAND.currency}${amountPerStamp}/stamp`
      : `${totalSlots} Stamps per Card`;
  ctx.fillText(ruleText, width / 2 + 210, infoY + 76);

  // Rewards section
  if (activeRewards.length > 0) {
    ctx.fillStyle = tokens.muted;
    ctx.font = '700 20px Inter, system-ui, sans-serif';
    ctx.fillText('UNLOCKABLE REWARDS', width / 2, 1206);

    const gap = 20;
    const count = activeRewards.length;
    const totalW = width - 220;
    const pillW = (totalW - gap * (count - 1)) / count;
    const startX = 110;
    const pillY = 1236;

    activeRewards.forEach((rw, idx) => {
      const x = startX + idx * (pillW + gap);
      drawRoundedRect(ctx, x, pillY, pillW, 116, 22);
      ctx.fillStyle = tokens.brandLight;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tokens.brand;
      ctx.stroke();

      ctx.fillStyle = tokens.accent;
      ctx.font = '800 30px Poppins, Inter, system-ui, sans-serif';
      ctx.fillText(rw.label, x + pillW / 2, pillY + 46);

      ctx.fillStyle = tokens.ink;
      ctx.font = '600 21px Inter, system-ui, sans-serif';
      ctx.fillText(`At ${rw.stampsRequired} Stamps`, x + pillW / 2, pillY + 86);
    });
  }

  // Footer
  ctx.fillStyle = tokens.muted;
  ctx.font = '500 22px Inter, system-ui, sans-serif';
  ctx.fillText('Powered by TapStamp · Instant Browser Loyalty', width / 2, 1418);

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  const slug = business?.slug || business?.id || 'store';
  link.download = focusReward
    ? `${slug}-${focusReward.stampsRequired}stamps-qr.png`
    : `${slug}-standee-poster.png`;
  link.click();
  return true;
}

/**
 * Open a print-ready poster window so the owner can Save as PDF or print directly.
 */
export function printStandeePdf({
  sourceCanvas,
  business,
  rewards = [],
  focusReward = null,
}) {
  if (!sourceCanvas || typeof window === 'undefined') return false;

  const qrDataUrl = sourceCanvas.toDataURL('image/png');
  const tokens = resolveThemeTokens(business?.theme);
  const storeName = escapeHtml(business?.name || 'Tea Post');
  const address = escapeHtml(business?.address || '');
  const storeCode = escapeHtml(business?.storeCode || 'TEAPOST-101');
  const totalSlots = Number(business?.totalSlots || 15);
  const amountPerStamp = Number(business?.amountPerStamp || 0);
  const activeRewards = focusReward ? [focusReward] : getActiveMilestones(rewards);
  const headlineText = focusReward
    ? `Visit ${focusReward.stampsRequired} Times &rarr; ${escapeHtml(focusReward.label)}`
    : 'Scan to Collect Stamps &amp; Earn Rewards';
  const subText = focusReward?.title
    ? escapeHtml(focusReward.title)
    : 'Point your phone camera below — no app download required';

  const rewardsHtml = activeRewards
    .map(
      (r) => `
      <div class="reward-pill">
        <div class="reward-label">${escapeHtml(r.label)}</div>
        <div class="reward-req">At ${r.stampsRequired} Stamps</div>
      </div>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${storeName} — Loyalty Standee Poster</title>
  <style>
    @page { size: A5 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: ${tokens.bg};
      color: ${tokens.ink};
      display: flex;
      justify-content: center;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .poster {
      width: 100%;
      max-width: 480px;
      background: ${tokens.card};
      border: 2px solid ${tokens.line};
      border-radius: 24px;
      overflow: hidden;
      text-align: center;
      box-shadow: 0 12px 32px rgba(0,0,0,0.28);
    }
    .banner {
      background: linear-gradient(135deg, ${tokens.brandDeep}, ${tokens.brand}, ${tokens.brandRich});
      padding: 26px 20px 24px;
      color: #fff;
    }
    .tag {
      display: inline-block;
      background: ${tokens.accent};
      color: #111612;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 5px 14px;
      border-radius: 999px;
    }
    h1 { margin: 12px 0 4px; font-size: 28px; font-weight: 800; }
    .addr { margin: 0; font-size: 13px; opacity: 0.85; }
    .body { padding: 22px 22px 24px; }
    .headline { margin: 0; font-size: 18px; font-weight: 700; }
    .sub { margin: 6px 0 18px; font-size: 12px; color: ${tokens.muted}; }
    .qr-box {
      display: inline-block;
      background: #fff;
      padding: 16px;
      border-radius: 20px;
      border: 3px solid ${tokens.accent};
    }
    .qr-box img { display: block; width: 200px; height: 200px; image-rendering: pixelated; }
    .meta {
      margin-top: 18px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      background: ${tokens.surface};
      border: 1px solid ${tokens.line};
      border-radius: 14px;
      padding: 12px;
    }
    .meta-label { font-size: 10px; font-weight: 700; letter-spacing: 0.06em; color: ${tokens.muted}; }
    .meta-val { margin-top: 4px; font-size: 15px; font-weight: 800; }
    .code { font-family: ui-monospace, monospace; color: ${tokens.accent}; }
    .rewards-title { margin: 18px 0 10px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; color: ${tokens.muted}; }
    .rewards { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
    .reward-pill {
      background: ${tokens.brandLight};
      border: 1.5px solid ${tokens.brand};
      border-radius: 12px;
      padding: 10px 8px;
    }
    .reward-label { font-size: 15px; font-weight: 800; color: ${tokens.accent}; }
    .reward-req { font-size: 11px; font-weight: 600; margin-top: 2px; }
    .foot { margin-top: 18px; font-size: 11px; color: ${tokens.muted}; }
  </style>
</head>
<body>
  <div class="poster">
    <div class="banner">
      <span class="tag">DIGITAL LOYALTY CARD</span>
      <h1>${storeName}</h1>
      ${address ? `<p class="addr">${address}</p>` : ''}
    </div>
    <div class="body">
      <p class="headline">${headlineText}</p>
      <p class="sub">${subText}</p>
      <div class="qr-box"><img src="${qrDataUrl}" alt="${storeName} QR Code" /></div>
      <div class="meta">
        <div>
          <div class="meta-label">STORE CODE</div>
          <div class="meta-val code">${storeCode}</div>
        </div>
        <div>
          <div class="meta-label">STAMP RULE</div>
          <div class="meta-val">${
            amountPerStamp > 0
              ? `${totalSlots} Stamps · ${BRAND.currency}${amountPerStamp}/stamp`
              : `${totalSlots} Stamps / Card`
          }</div>
        </div>
      </div>
      ${
        activeRewards.length > 0
          ? `<div class="rewards-title">UNLOCKABLE REWARDS</div><div class="rewards">${rewardsHtml}</div>`
          : ''
      }
      <div class="foot">Powered by TapStamp · Save or Print as PDF</div>
    </div>
  </div>
  <script>
    window.addEventListener('load', () => {
      setTimeout(() => { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=620,height=840');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
