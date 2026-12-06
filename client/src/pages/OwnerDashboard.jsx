import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">{t('owner.title')}</h1>
      <p className="text-gray-600 mt-2">{t('owner.welcome', { name: user.name })}</p>
    </div>
  );
}