import { Gift, Home, QrCode, Stamp, User } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';

const LEFT_ITEMS = [
  { id: 'home', label: 'Home', to: '/app/home', icon: Home },
  { id: 'stamps', label: 'Stamps', to: '/app/stamps', icon: Stamp },
];

const RIGHT_ITEMS = [
  { id: 'rewards', label: 'Rewards', to: '/app/rewards', icon: Gift },
  { id: 'profile', label: 'Profile', to: '/app/profile', icon: User },
];

export function BottomNav({ embeddedRoute, onEmbeddedNavigate, basePath = '' }) {
  const location = useLocation();
  const navigate = useNavigate();

  const isEmbedded = typeof onEmbeddedNavigate === 'function';

  const isActive = (item) => {
    if (isEmbedded) return embeddedRoute === item.id;
    const targetPath = `${basePath}${item.to}`;
    return (
      location.pathname === targetPath ||
      (item.id === 'stamps' && location.pathname === `${basePath}/app`)
    );
  };

  const renderItem = (item) => {
    const Icon = item.icon;
    const active = isActive(item);

    if (isEmbedded) {
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onEmbeddedNavigate(item.id)}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors ${
            active ? 'text-brand-fg font-semibold' : 'text-muted hover:text-ink'
          }`}
          aria-current={active ? 'page' : undefined}
        >
          <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
          <span>{item.label}</span>
        </button>
      );
    }

    return (
      <NavLink
        key={item.id}
        to={`${basePath}${item.to}`}
        className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors ${
          active ? 'text-brand-fg font-semibold' : 'text-muted hover:text-ink'
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  const handleScanClick = () => {
    if (isEmbedded) {
      onEmbeddedNavigate('scan');
    } else {
      navigate(`${basePath}/app/scan`);
    }
  };

  const scanActive = isEmbedded
    ? embeddedRoute === 'scan'
    : location.pathname === `${basePath}/app/scan`;

  return (
    <nav
      aria-label="Customer app navigation"
      className="relative z-20 mt-auto border-t border-line bg-card/95 px-2 pb-2 pt-1.5 backdrop-blur-md"
    >
      <div className="grid grid-cols-5 items-center">
        {LEFT_ITEMS.map(renderItem)}

        <div className="relative flex flex-col items-center justify-center">
          <div className="relative -mt-6 flex items-center justify-center">
            <span
              aria-hidden="true"
              className="scan-pulse-ring absolute h-14 w-14 rounded-full bg-accent/35"
            />
            <button
              type="button"
              onClick={handleScanClick}
              aria-label="Scan QR code"
              aria-current={scanActive ? 'page' : undefined}
              className={`relative flex h-14 w-14 items-center justify-center rounded-full bg-accent text-[#111612] shadow-lg ring-4 ring-card transition-transform active:scale-95 hover:brightness-105 ${
                scanActive ? 'ring-brand-light' : ''
              }`}
            >
              <QrCode className="h-6 w-6" strokeWidth={2.2} />
            </button>
          </div>
          <span className="mt-0.5 text-[10px] font-semibold text-accent">
            Scan
          </span>
        </div>

        {RIGHT_ITEMS.map(renderItem)}
      </div>
    </nav>
  );
}
