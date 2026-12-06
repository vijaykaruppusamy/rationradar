import { useTranslation } from 'react-i18next';

export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const isTamil = i18n.language === 'ta';

  return (
    <button
      onClick={() => i18n.changeLanguage(isTamil ? 'en' : 'ta')}
      className="border border-white/60 px-2 py-1 rounded text-xs"
    >
      {isTamil ? 'English' : 'தமிழ்'}
    </button>
  );
}