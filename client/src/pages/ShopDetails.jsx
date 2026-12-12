import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';
import Spinner from '../components/Spinner';
import {
  CheckCircleIcon,
  ClockIcon,
  HeartIcon,
  MapPinIcon,
  NavigationIcon,
  UsersIcon,
} from '../components/Icons';

const STATUS_STYLE = {
  available: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  low: 'bg-amber-50 text-amber-800 border-amber-200',
  out: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ShopDetails() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [shop, setShop] = useState(null);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [favIds, setFavIds] = useState([]);
  const [msg, setMsg] = useState('');
  const [reportingItem, setReportingItem] = useState('');

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 3500);
  };

  const loadStock = async () => {
    const res = await api.get(`/stock/shop/${id}`);
    setStock(res.data.stock);
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/shops/${id}`), api.get(`/stock/shop/${id}`)])
      .then(([shopRes, stockRes]) => {
        if (active) {
          setShop(shopRes.data.shop);
          setStock(stockRes.data.stock);
          setNotFound(false);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api
      .get('/users/favourites')
      .then((res) => {
        if (active) setFavIds((res.data.favourites || []).map((f) => f._id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, id]);

  const isFav = Boolean(user) && favIds.includes(id);

  const toggleFav = async () => {
    try {
      if (isFav) {
        await api.delete(`/users/favourites/${id}`);
        setFavIds((list) => list.filter((f) => f !== id));
      } else {
        await api.post(`/users/favourites/${id}`);
        setFavIds((list) => [...list, id]);
      }
    } catch {
      flash(t('owner.failed'));
    }
  };

  const report = async (item) => {
    setReportingItem(item);
    try {
      const res = await api.post('/reports', { shopId: id, item, type: 'out_of_stock' });
      if (res.data.autoMarkedOut) {
        flash(t('shops.autoOut'));
      } else {
        flash(
          `${t('shops.reported')} (${t('shops.reportCount', {
            count: res.data.reportCount,
            threshold: res.data.threshold,
          })})`
        );
      }
      await loadStock();
    } catch (err) {
      const m = err.response?.data?.message || '';
      flash(m.includes('already') ? t('shops.alreadyReported') : t('owner.failed'));
    } finally {
      setReportingItem('');
    }
  };

  if (loading) return <Spinner label={t('shops.loading')} />;
  if (notFound || !shop) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-sm">
          <p className="font-semibold text-slate-700">{t('shops.notFound')}</p>
          <Link
            to="/"
            className="inline-block rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
          >
            &larr; {t('shops.back')}
          </Link>
        </div>
      </div>
    );
  }

  const isCustomer = user?.role === 'customer';
  const coords = shop.location?.coordinates;
  const directionsUrl =
    Array.isArray(coords) && coords.length === 2
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
      >
        &larr; {t('shops.back')}
      </Link>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {shop.shopCode && (
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {shop.shopCode}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 border border-emerald-200">
                <CheckCircleIcon className="w-3.5 h-3.5" />
                {t('shops.verified')}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  shop.isClosedToday ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {shop.isClosedToday ? t('shops.closed') : t('shops.open')}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{shop.name}</h1>
            <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
              <MapPinIcon className="mt-0.5 w-4 h-4 shrink-0 text-emerald-700" />
              <span>{shop.area ? `${shop.area} • ${shop.address}` : shop.address}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {directionsUrl && (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <NavigationIcon className="w-4 h-4 text-emerald-700" />
                {t('shops.directions')}
              </a>
            )}
            {user ? (
              <button
                type="button"
                onClick={toggleFav}
                aria-pressed={isFav}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isFav
                    ? 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <HeartIcon filled={isFav} className="w-4 h-4" />
                {isFav ? t('shops.unfav') : t('shops.fav')}
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <HeartIcon className="w-4 h-4" />
                {t('shops.loginToFav')}
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <ClockIcon className="w-3.5 h-3.5" />
              {t('shops.timings')}
            </p>
            <p className="mt-1 font-bold text-slate-800 tabular-nums">
              {shop.timings?.open} – {shop.timings?.close}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <UsersIcon className="w-3.5 h-3.5" />
              {t('shops.crowd')}
            </p>
            <p className="mt-1 font-bold text-slate-800">{t(`crowd.${shop.crowdLevel}`)}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-500">{t('shops.holidays')}</p>
            <p className="mt-1 font-bold text-slate-800">
              {shop.holidays?.length ? shop.holidays.map((d) => t(`days.${d}`, d)).join(', ') : t('shops.none')}
            </p>
          </div>
        </div>
      </section>

      {msg && (
        <p role="status" aria-live="polite" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-900">
          {msg}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">{t('shops.stockTitle')}</h2>
        <div className="divide-y divide-slate-100">
          {stock.map((s) => (
            <div key={s.item} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-bold text-slate-900">{t(`items.${s.item}`)}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[s.status]}`}>
                    {t(`status.${s.status}`)}
                  </span>
                  {s.quantity !== null && s.quantity !== undefined && (
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      ({s.quantity} {t('shops.unitKg')})
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {s.lastUpdated ? `${t('shops.updated')}: ${new Date(s.lastUpdated).toLocaleString()}` : t('shops.noUpdate')}
                </p>
                {s.reportCount > 0 && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">
                    {t('shops.reportCount', { count: s.reportCount, threshold: s.threshold })}
                  </p>
                )}
              </div>

              {isCustomer && s.status !== 'out' && (
                <button
                  type="button"
                  disabled={reportingItem === s.item}
                  onClick={() => report(s.item)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  {t('shops.report')}
                </button>
              )}
            </div>
          ))}
        </div>

        {!user && (
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
              {t('shops.loginToReport')}
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
