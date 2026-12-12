import { useTranslation } from 'react-i18next';

export default function LanguageToggle() {
  const { i18n } = useTranslation();
  const isTamil = i18n.language === 'ta';

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(isTamil ? 'en' : 'ta')}
      aria-label={isTamil ? 'Switch language to English' : 'Switch language to Tamil'}
      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-800/60 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <span className="opacity-75">A / அ</span>
      <span>{isTamil ? 'English' : 'தமிழ்'}</span>
    </button>
  );
}
