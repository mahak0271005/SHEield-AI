import { useState } from 'react';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import BrandMark from '../components/common/BrandMark';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD },
  { label: 'Contacts', to: ROUTES.CONTACTS },
  { label: 'Safe Journey', to: ROUTES.JOURNEY },
  { label: 'SOS', to: ROUTES.EMERGENCY },
  { label: 'AI Assistant', to: ROUTES.AI_ASSISTANT },
  { label: 'Profile', to: ROUTES.PROFILE },
];

/**
 * Shared layout shell for authenticated pages (Dashboard, Contacts, Profile, and future modules).
 */
export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  }

  function navLinkClass({ isActive }) {
    return `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
      isActive
        ? 'bg-wine text-champagne border border-champagne/35'
        : 'text-grey-pink hover:bg-wine/60 hover:text-warm-white'
    }`;
  }

  return (
    <div className="min-h-screen bg-burgundy text-warm-white">
      <header className="sticky top-0 z-30 border-b border-mauve/35 bg-plum/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandMark to={ROUTES.DASHBOARD} />

          {/* Desktop navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1.5 lg:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <NavLink
              to={ROUTES.NOTIFICATIONS}
              aria-label="Notifications"
              className={({ isActive }) =>
                `rounded-lg p-2 transition-colors ${
                  isActive
                    ? 'bg-wine text-champagne'
                    : 'text-grey-pink hover:bg-wine/60 hover:text-warm-white'
                }`
              }
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </NavLink>

            {user && (
              <span className="hidden rounded-full border border-mauve/45 bg-wine/60 px-3 py-1 text-xs text-warm-white sm:inline-block">
                {user.fullName || user.email}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="hidden cursor-pointer items-center gap-1.5 rounded-lg border border-mauve/45 px-3 py-1.5 text-xs font-medium text-grey-pink transition-colors hover:border-rose/60 hover:text-warm-white sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="cursor-pointer rounded-lg border border-mauve/45 p-2 text-warm-white lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-mauve/35 bg-plum px-4 py-3 lg:hidden">
            <nav aria-label="Mobile navigation" className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-3 flex items-center justify-between border-t border-mauve/30 pt-3">
              <span className="truncate text-xs text-grey-pink">
                {user?.fullName || user?.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-mauve/45 px-3 py-1.5 text-xs font-medium text-warm-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
