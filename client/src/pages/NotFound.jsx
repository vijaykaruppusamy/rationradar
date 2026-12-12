import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { RadarIcon } from '../components/Icons';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <RadarIcon className="w-8 h-8" />
        </span>
        <h1 className="mt-4 text-4xl font-extrabold text-slate-900">404</h1>
        <p className="mt-2 text-base font-bold text-slate-800">{t('notFound.title')}</p>
        <p className="mt-1 text-sm text-slate-600">{t('notFound.text')}</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-800"
        >
          {t('notFound.home')}
        </Link>
      </div>
    </div>
  );
}
