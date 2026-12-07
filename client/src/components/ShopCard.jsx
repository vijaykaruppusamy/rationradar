import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const COLOR = {
  available: 'bg-green-100 text-green-800',
  low: 'bg-yellow-100 text-yellow-800',
  out: 'bg-red-100 text-red-800',
};

export default function ShopCard({ shop, onSelect, selected }) {
  const { t } = useTranslation();

  const latest = ITEMS.map((i) => shop.stock[i].lastUpdated)
    .filter(Boolean)
    .sort()
    .pop();

  return (
    <div
      onClick={() => onSelect(shop.id)}
      className={`bg-white rounded shadow p-3 cursor-pointer border-2 ${
        selected ? 'border-green-600' : 'border-transparent'
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <div>
          <h3 className="font-bold">{shop.name}</h3>
          <p className="text-xs text-gray-500">{shop.area || shop.address}</p>
        </div>
        <span className="text-sm text-green-700 whitespace-nowrap">
          {shop.distanceKm} {t('shops.away')}
        </span>
      </div>

      <div className="flex flex-wrap gap-1 mt-2">
        {ITEMS.map((item) => (
          <span key={item} className={`text-xs px-2 py-0.5 rounded ${COLOR[shop.stock[item].status]}`}>
            {t(`items.${item}`)}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-gray-600 mt-2">
        <span>
          {shop.isClosedToday ? (
            <b className="text-red-600">{t('shops.closed')}</b>
          ) : (
            <b className="text-green-700">{t('shops.open')}</b>
          )}{' '}
          {shop.timings.open}-{shop.timings.close}
        </span>
        <span>
          {t('shops.crowd')}: {t(`crowd.${shop.crowdLevel}`)}
        </span>
        <span>
          {shop.availableCount}/5 {t('shops.available')}
        </span>
      </div>
            <Link
        to={`/shop/${shop.id}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-block mt-2 text-sm text-green-700 underline"
      >
        {t('shops.details')} &rarr;
      </Link>

      <p className="text-xs text-gray-400 mt-1">
        {latest ? `${t('shops.updated')}: ${new Date(latest).toLocaleString()}` : t('shops.noUpdate')}
      </p>
    </div>
  );
}