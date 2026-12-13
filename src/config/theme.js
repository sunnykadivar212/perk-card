export const THEME_PRESETS = [
  {
    id: 'chai-lounge',
    name: 'Warm Chai Lounge',
    mode: 'dark',
    brand: '#237A3B',
    brandFg: '#6EE787',
    accent: '#E6A817',
    bg: '#101511',
    card: '#182019',
    surface: '#212B22',
    line: '#2E3C2F',
    ink: '#F5EFE6',
    muted: '#9CA89C',
  },
  {
    id: 'midnight-emerald',
    name: 'Midnight Charcoal & Gold',
    mode: 'dark',
    brand: '#059669',
    brandFg: '#34D399',
    accent: '#F59E0B',
    bg: '#0B0F14',
    card: '#131922',
    surface: '#1B2430',
    line: '#283546',
    ink: '#F3F4F6',
    muted: '#94A3B8',
  },
  {
    id: 'espresso-lounge',
    name: 'Espresso & Copper Dark',
    mode: 'dark',
    brand: '#B45309',
    brandFg: '#FBBF24',
    accent: '#E07A5F',
    bg: '#14100E',
    card: '#1E1815',
    surface: '#2A211D',
    line: '#3B2F2A',
    ink: '#F6EDE4',
    muted: '#AD9E92',
  },
  {
    id: 'botanical-light',
    name: 'Tea Post Botanical Light',
    mode: 'light',
    brand: '#1B5E20',
    brandFg: '#1B5E20',
    accent: '#E6A817',
    bg: '#F8FAF7',
    card: '#FFFFFF',
    surface: '#EFF4EE',
    line: '#DCE5DB',
    ink: '#182019',
    muted: '#687569',
  },
  {
    id: 'crimson-light',
    name: 'Crimson Berry Light',
    mode: 'light',
    brand: '#8B0F1C',
    brandFg: '#8B0F1C',
    accent: '#F5B800',
    bg: '#FAF7F5',
    card: '#FFFFFF',
    surface: '#F4EFEC',
    line: '#E6DFDA',
    ink: '#1B1B1F',
    muted: '#7B7B85',
  },
];

export const DEFAULT_THEME = THEME_PRESETS[0];

function parseHex(hex = '#237A3B') {
  const clean = String(hex).replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length !== 6) return [35, 122, 59];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function toHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA, hexB, ratio) {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  return toHex(
    r1 + (r2 - r1) * ratio,
    g1 + (g2 - g1) * ratio,
    b1 + (b2 - b1) * ratio
  );
}

function isColorDark(hex) {
  const [r, g, b] = parseHex(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function hexToRgbTriplet(hex) {
  const [r, g, b] = parseHex(hex);
  return `${r} ${g} ${b}`;
}

export function resolveThemeTokens(theme = {}) {
  const brand = theme.brand || DEFAULT_THEME.brand;
  const accent = theme.accent || DEFAULT_THEME.accent;
  const bg = theme.bg || DEFAULT_THEME.bg;
  const dark = theme.mode ? theme.mode === 'dark' : isColorDark(bg);

  const card = theme.card || (dark ? mixHex(bg, '#FFFFFF', 0.05) : '#FFFFFF');
  const surface =
    theme.surface || (dark ? mixHex(bg, '#FFFFFF', 0.1) : mixHex(bg, '#000000', 0.04));
  const line =
    theme.line || (dark ? mixHex(bg, '#FFFFFF', 0.16) : mixHex(bg, '#000000', 0.11));
  const ink = theme.ink || (dark ? '#F5EFE6' : '#182019');
  const muted = theme.muted || (dark ? '#9CA89C' : '#687569');
  const brandFg =
    theme.brandFg || (dark ? mixHex(brand, '#FFFFFF', 0.45) : brand);

  return {
    id: theme.id || 'custom',
    mode: dark ? 'dark' : 'light',
    brand,
    brandFg,
    brandDark: mixHex(brand, '#000000', 0.24),
    brandDeep: mixHex(brand, '#000000', 0.42),
    brandRich: mixHex(brand, '#FFFFFF', 0.12),
    brandLight: dark ? mixHex(card, brand, 0.22) : mixHex(brand, '#FFFFFF', 0.88),
    accent,
    bg,
    card,
    surface,
    line,
    ink,
    muted,
  };
}

export function applyThemeToDocument(theme) {
  if (typeof document === 'undefined') return;
  const tokens = resolveThemeTokens(theme);
  const root = document.documentElement;
  root.style.setProperty('--brand', tokens.brand);
  root.style.setProperty('--brand-rgb', hexToRgbTriplet(tokens.brand));
  root.style.setProperty('--brand-fg', tokens.brandFg);
  root.style.setProperty('--brand-dark', tokens.brandDark);
  root.style.setProperty('--brand-deep', tokens.brandDeep);
  root.style.setProperty('--brand-rich', tokens.brandRich);
  root.style.setProperty('--brand-light', tokens.brandLight);
  root.style.setProperty('--brand-light-rgb', hexToRgbTriplet(tokens.brandLight));
  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--accent-rgb', hexToRgbTriplet(tokens.accent));
  root.style.setProperty('--bg', tokens.bg);
  root.style.setProperty('--bg-rgb', hexToRgbTriplet(tokens.bg));
  root.style.setProperty('--card', tokens.card);
  root.style.setProperty('--card-rgb', hexToRgbTriplet(tokens.card));
  root.style.setProperty('--surface', tokens.surface);
  root.style.setProperty('--surface-rgb', hexToRgbTriplet(tokens.surface));
  root.style.setProperty('--line', tokens.line);
  root.style.setProperty('--line-rgb', hexToRgbTriplet(tokens.line));
  root.style.setProperty('--ink', tokens.ink);
  root.style.setProperty('--ink-rgb', hexToRgbTriplet(tokens.ink));
  root.style.setProperty('--muted', tokens.muted);
  root.style.setProperty('--muted-rgb', hexToRgbTriplet(tokens.muted));
  root.style.colorScheme = tokens.mode;
}
