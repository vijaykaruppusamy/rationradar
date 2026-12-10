import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';

const STATUS_STYLE = {
  available: 'bg-green-100 text-green-800',
  low: 'bg-yellow-100 text-yellow-800',
  out: 'bg-red-100 text-red-800',
};

export default function ShopDetails() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [shop, setShop] = useState(null);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [msg, setMsg] = useState('');

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 3000);
  };

  const loadStock = async () => {
    const res = await api.get(`/stock/shop/${id}`);
    setStock(res.data.stock);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [shopRes, stockRes] = await Promise.all([
          api.get(`/shops/${id}`),
          api.get(`/stock/shop/${id}`),
        ]);
        setShop(shopRes.data.shop);
        setStock(stockRes.data.stock);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // Is this shop in the user's favourites?
  useEffect(() => {
    if (!user) {
      setIsFav(false);
      return;
    }
    api
      .get('/users/favourites')
      .then((res) => setIsFav(res.data.favourites.some((f) => f._id === id)))
      .catch(() => {});
  }, [user, id]);

  const toggleFav = async () => {
    try {
      if (isFav) await api.delete(`/users/favourites/${id}`);
      else await api.post(`/users/favourites/${id}`);
      setIsFav(!isFav);
    } catch {
      flash(t('owner.failed'));
    }
  };

  const report = async (item) => {
    try {
      const res = await api.post('/reports', { shopId: id, item, type: 'out_of_stock' });
      if (res.data.autoMarkedOut) {
        flash(t('shops.autoOut'));
        await loadStock();
      } else {
        flash(
          `${t('shops.reported')} (${t('shops.reportCount', {
            count: res.data.reportCount,
            threshold: res.data.threshold,
          })})`
        );
      }
    } catch (err) {
      const m = err.response?.data?.message || '';
      flash(m.includes('already') ? t('shops.alreadyReported') : t('owner.failed'));
    }
  };

  if (loading) return <Spinner />;
  if (notFound || !shop) {
    return (
      <div className="p-6">
        <p className="mb-3">{t('shops.notFound')}</p>
        <Link to="/" className="text-green-700 underline">{t('shops.back')}</Link>
      </div>
    );
  }

  const isCustomer = user?.role === 'customer';

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-4">
      <Link to="/" className="text-green-700 underline text-sm">&larr; {t('shops.back')}</Link>

      <div className="bg-white rounded shadow p-4">
        <div className="flex flex-wrap justify-between items-start gap-2">
          <div>
            <h1 className="text-2xl font-bold">{shop.name}</h1>
            <p className="text-gray-600 text-sm">{shop.address}</p>
          </div>
          {user ? (
            <button
              onClick={toggleFav}
              className={`px-3 py-1 rounded border text-sm ${
                isFav ? 'bg-pink-600 text-white' : 'bg-white text-gray-700'
              }`}
            >
              {isFav ? '\u2665 ' + t('shops.unfav') : '\u2661 ' + t('shops.fav')}
            </button>
          ) : (
            <Link to="/login" className="text-sm text-green-700 underline">{t('shops.loginToFav')}</Link>
          )}
        </div>

        <div className="mt-3 text-sm space-y-1">
          <p>
            {shop.isClosedToday ? (
              <b className="text-red-600">{t('shops.closed')}</b>
            ) : (
              <b className="text-green-700">{t('shops.open')}</b>
            )}
          </p>
          <p>{t('shops.timings')}: {shop.timings?.open} - {shop.timings?.close}</p>
          <p>
            {t('shops.holidays')}: {shop.holidays?.length ? shop.holidays.join(', ') : t('shops.none')}
          </p>
          <p>{t('shops.crowd')}: {t(`crowd.${shop.crowdLevel}`)}</p>
        </div>
      </div>

      {msg && <p className="bg-blue-100 text-blue-800 p-2 rounded text-sm">{msg}</p>}

      <div className="bg-white rounded shadow p-4">
        <h2 className="font-bold mb-3">{t('shops.stockTitle')}</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500">
              <th className="pb-2">{t('shops.item')}</th>
              <th className="pb-2">{t('shops.status')}</th>
              <th className="pb-2 hidden sm:table-cell">{t('shops.updated')}</th>
              <th className="pb-2"></th>
            </tr>
          </thead>
          <tbody>
            {stock.map((s) => (
              <tr key={s.item} className="border-t">
                <td className="py-2 font-medium">{t(`items.${s.item}`)}</td>
                <td className="py-2">
                  <span className={`px-2 py-0.5 rounded text-xs ${STATUS_STYLE[s.status]}`}>
                    {t(`status.${s.status}`)}
                  </span>
                </td>
                <td className="py-2 text-xs text-gray-500 hidden sm:table-cell">
                  {s.lastUpdated ? new Date(s.lastUpdated).toLocaleString() : t('shops.noUpdate')}
                </td>
                <td className="py-2 text-right">
                  {isCustomer && s.status !== 'out' && (
                    <button
                      onClick={() => report(s.item)}
                      className="text-xs text-red-600 underline"
                    >
                      {t('shops.report')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!isCustomer && (
          <p className="text-xs text-gray-500 mt-3">
            {user ? '' : <Link to="/login" className="underline">{t('shops.loginToReport')}</Link>}
          </p>
        )}
      </div>
    </div>
  );
}