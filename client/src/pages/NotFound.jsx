import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="p-10 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="font-medium mt-2">{t('notFound.title')}</p>
      <p className="text-gray-600 text-sm mt-1">{t('notFound.text')}</p>
      <Link to="/" className="inline-block mt-4 bg-green-700 text-white px-4 py-2 rounded">
        {t('notFound.home')}
      </Link>
    </div>
  );
}