import { useTranslation } from 'react-i18next';

export default function Home() {
  const { t } = useTranslation();
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">{t('home.title')}</h1>
      <p className="text-gray-600 mt-2">{t('home.subtitle')}</p>
    </div>
  );
}