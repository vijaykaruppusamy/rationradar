import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ClockIcon, MapPinIcon, NavigationIcon, UsersIcon } from './Icons';

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];

const STATUS_STYLE = {
  available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  low: 'bg-amber-50 text-amber-800 border-amber-200',
  out: 'bg-rose-50 text-rose-700 border-rose-200',
};

const DOT_STYLE = {
  available: 'bg-emerald-500',
  low: 'bg-amber-500',
  out: 'bg-rose-500',
};

export default function ShopCard({ shop, onSelect, selected }) {
  const { t } = useTranslation();

  const latest = ITEMS.map((i) => shop.stock?.[i]?.lastUpdated)
    .filter(Boolean)
    .sort()
    .pop();

  const coords = shop.location?.coordinates;
  const directionsUrl =
    Array.isArray(coords) && coords.length === 2
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : null;

  const shopId = shop.id || shop._id;

  return (
    <article
      onClick={() => onSelect?.(shopId)}
      className={`group rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
        onSelect ? 'cursor-pointer' : ''
      } ${
        selected
          ? 'border-emerald-600 ring-2 ring-emerald-500/20'
          : 'border-slate-200/90 hover:border-emerald-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 leading-snug">{shop.name}</h3>
            {shop.shopCode && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {shop.shopCode}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
            <MapPinIcon className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
            <span className="truncate">{shop.area ? `${shop.area} • ${shop.address}` : shop.address}</span>
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {shop.distanceKm !== undefined && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200 whitespace-nowrap tabular-nums">
              {shop.distanceKm} {t('shops.away')}
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              shop.isClosedToday
                ? 'bg-rose-100 text-rose-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {shop.isClosedToday ? t('shops.closed') : t('shops.open')}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {ITEMS.map((item) => {
          const st = shop.stock?.[item]?.status || 'out';
          return (
            <span
              key={item}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[st]}`}
            >
              <span className={`h-2 w-2 rounded-full ${DOT_STYLE[st]}`} aria-hidden="true" />
              <span>{t(`items.${item}`)}</span>
              <span className="sr-only">: {t(`status.${st}`)}</span>
            </span>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        {shop.timings && (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
            {shop.timings.open} – {shop.timings.close}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
          {t('shops.crowd')}: <strong className="font-semibold text-slate-800">{t(`crowd.${shop.crowdLevel}`)}</strong>
        </span>
        <span className="font-semibold text-emerald-700 tabular-nums">
          {shop.availableCount ?? 0}/5 {t('shops.available')}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <p className="text-[11px] text-slate-500">
          {latest ? `${t('shops.updated')}: ${new Date(latest).toLocaleString()}` : t('shops.noUpdate')}
        </p>

        <div className="flex items-center gap-2">
          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <NavigationIcon className="w-3.5 h-3.5 text-emerald-700" />
              {t('shops.directions')}
            </a>
          )}
          <Link
            to={`/shop/${shopId}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            {t('shops.details')} &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}
