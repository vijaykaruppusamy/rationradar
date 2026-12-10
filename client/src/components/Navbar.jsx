import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import LanguageToggle from './LanguageToggle';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-green-700 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
      <Link to="/" className="font-bold text-lg">
        {t('appName')}
      </Link>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <LanguageToggle />
        {user ? (
          <>
            {user.role !== 'owner' && <NotificationBell />}
                        {user.role !== 'owner' && <Link to="/favourites">{t('nav2.favourites')}</Link>}
            {user.role === 'owner' && <Link to="/owner">{t('nav.myShop')}</Link>}
            {user.role === 'admin' && <Link to="/admin">{t('nav.admin')}</Link>}
            <span className="hidden sm:inline">{user.name}</span>
            <button onClick={handleLogout} className="bg-white text-green-700 px-3 py-1 rounded">
              {t('nav.logout')}
            </button>
          </>
        ) : (
          <>
            <Link to="/login">{t('nav.login')}</Link>
            <Link to="/register">{t('nav.register')}</Link>
          </>
        )}
      </div>
    </nav>
  );
}