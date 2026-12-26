import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const Landing = lazy(() => import('./pages/Landing'));
const Admin = lazy(() => import('./pages/Admin'));
const Signup = lazy(() => import('./pages/Signup'));
const Login = lazy(() => import('./pages/Login'));
const SuperAdmin = lazy(() => import('./pages/SuperAdmin'));
const Legal = lazy(() => import('./pages/Legal'));
const NotFound = lazy(() => import('./pages/NotFound'));
const CustomerAppShell = lazy(() =>
  import('./components/layout/CustomerAppShell').then((mod) => ({
    default: mod.CustomerAppShell,
  }))
);

function PageLoader() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-light border-t-brand" />
        <p className="text-xs font-medium text-muted">Loading TapStamp...</p>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/superadmin" element={<SuperAdmin />} />
        <Route path="/privacy" element={<Legal page="privacy" />} />
        <Route path="/terms" element={<Legal page="terms" />} />
        <Route path="/refund-policy" element={<Legal page="refund" />} />
        <Route path="/contact" element={<Legal page="contact" />} />

        {/* Default store (Tea Post) */}
        <Route path="/app" element={<Navigate to="/app/stamps" replace />} />
        <Route path="/app/home" element={<CustomerAppShell />} />
        <Route path="/app/stamps" element={<CustomerAppShell />} />
        <Route path="/app/rewards" element={<CustomerAppShell />} />
        <Route path="/app/scan" element={<CustomerAppShell />} />
        <Route path="/app/profile" element={<CustomerAppShell />} />
        <Route path="/admin" element={<Admin />} />

        {/* Multi-tenant store routes (/s/:storeSlug/...) */}
        <Route path="/s/:storeSlug/app" element={<Navigate to="stamps" replace />} />
        <Route path="/s/:storeSlug/app/home" element={<CustomerAppShell />} />
        <Route path="/s/:storeSlug/app/stamps" element={<CustomerAppShell />} />
        <Route path="/s/:storeSlug/app/rewards" element={<CustomerAppShell />} />
        <Route path="/s/:storeSlug/app/scan" element={<CustomerAppShell />} />
        <Route path="/s/:storeSlug/app/profile" element={<CustomerAppShell />} />
        <Route path="/s/:storeSlug/admin" element={<Admin />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
