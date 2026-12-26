import { useId } from 'react';

/**
 * Standalone TapStamp icon mark (loyalty card + gold stamp seal + tap ripple).
 */
export function TapStampMark({ className = 'h-10 w-10', title = 'TapStamp logo' }) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `ts-bg-${uid}`;
  const goldGradId = `ts-gold-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <defs>
        <linearGradient id={bgGradId} x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#288943" />
          <stop offset="100%" stopColor="#154B24" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="23" y1="10" x2="38" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5BD2E" />
          <stop offset="100%" stopColor="#D9960C" />
        </linearGradient>
      </defs>

      {/* Emerald tile */}
      <rect width="48" height="48" rx="13" fill={`url(#${bgGradId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="46.5"
        height="46.5"
        rx="12.25"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
      />

      {/* Tap ripple arc */}
      <path
        d="M36.8 7.4a11.5 11.5 0 0 1 4.9 6.6"
        stroke="#F5EFE6"
        strokeOpacity="0.88"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Loyalty stamp card */}
      <rect x="8.5" y="15.5" width="25" height="24" rx="6" fill="#F5EFE6" />

      {/* Collected stamp slots */}
      <circle cx="15.75" cy="23.25" r="2.65" fill="#237A3B" fillOpacity="0.28" />
      <circle cx="15.75" cy="32.25" r="2.65" fill="#237A3B" fillOpacity="0.28" />
      <circle cx="25.25" cy="32.25" r="2.65" fill="#237A3B" fillOpacity="0.28" />

      {/* Emerald cutout halo behind stamp seal */}
      <circle cx="30.5" cy="17.5" r="9.7" fill="#1C622F" />

      {/* Gold stamp seal */}
      <circle cx="30.5" cy="17.5" r="7.7" fill={`url(#${goldGradId})`} />

      {/* Crisp checkmark inside seal */}
      <path
        d="M27.1 17.6l2.25 2.25 4.55-4.7"
        stroke="#101511"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const SIZE_MAP = {
  sm: {
    mark: 'h-9 w-9',
    text: 'text-lg',
  },
  md: {
    mark: 'h-10 w-10',
    text: 'text-lg',
  },
  lg: {
    mark: 'h-12 w-12',
    text: 'text-xl',
  },
};

/**
 * Full TapStamp brand lockup (icon mark + wordmark).
 */
export function BrandLogo({
  size = 'md',
  showWordmark = true,
  className = '',
  markClassName = '',
}) {
  const dims = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <TapStampMark
        className={`${dims.mark} shrink-0 drop-shadow-sm ${markClassName}`}
      />
      {showWordmark && (
        <span
          className={`font-display ${dims.text} font-extrabold tracking-tight text-ink`}
        >
          Tap<span className="text-accent">Stamp</span>
        </span>
      )}
    </span>
  );
}
