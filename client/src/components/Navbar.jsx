import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/useAuth';
import LanguageToggle from './LanguageToggle';
import NotificationBell from './NotificationBell';
import { CloseIcon, MenuIcon, RadarIcon } from './Icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
      isActive ? 'bg-white/20 text-white' : 'text-emerald-50 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-[1050] bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 text-white shadow-md">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-emerald-100 ring-1 ring-white/20">
            <RadarIcon className="w-5 h-5" />
          </span>
          <div>
            <span className="block text-base font-extrabold tracking-tight leading-none">{t('appName')}</span>
            <span className="hidden sm:block text-[11px] font-medium text-emerald-100/85 mt-0.5">{t('tagline')}</span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            {user && user.role !== 'owner' && (
              <NavLink to="/favourites" className={navLinkClass}>
                {t('nav.favourites')}
              </NavLink>
            )}
            {user?.role === 'owner' && (
              <NavLink to="/owner" className={navLinkClass}>
                {t('nav.myShop')}
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                {t('nav.admin')}
              </NavLink>
            )}
          </div>

          <LanguageToggle />
          {user && user.role !== 'owner' && <NotificationBell />}

          {user ? (
            <div className="hidden md:flex items-center gap-2.5 pl-1">
              <div className="text-right leading-tight">
                <span className="block text-xs font-semibold text-white">{user.name}</span>
                <span className="block text-[10px] uppercase tracking-wider text-emerald-200">
                  {t(`nav.role.${user.role}`)}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <NavLink to="/login" className={navLinkClass}>
                {t('nav.login')}
              </NavLink>
              <Link
                to="/register"
                className="rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {t('nav.register')}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {menuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-emerald-600/60 bg-emerald-800/95 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
              {t('nav.home')}
            </NavLink>
            {user ? (
              <>
                {user.role !== 'owner' && (
                  <NavLink to="/favourites" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                    {t('nav.favourites')}
                  </NavLink>
                )}
                {user.role === 'owner' && (
                  <NavLink to="/owner" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                    {t('nav.myShop')}
                  </NavLink>
                )}
                {user.role === 'admin' && (
                  <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                    {t('nav.admin')}
                  </NavLink>
                )}
                <div className="mt-2 flex items-center justify-between border-t border-emerald-600/60 pt-3">
                  <div>
                    <p className="text-sm font-semibold text-white">{user.name}</p>
                    <p className="text-xs text-emerald-200">{t(`nav.role.${user.role}`)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-emerald-800"
                  >
                    {t('nav.logout')}
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 pt-2 border-t border-emerald-600/60">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-white/40 py-2 text-center text-sm font-semibold text-white"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-white py-2 text-center text-sm font-bold text-emerald-800"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
