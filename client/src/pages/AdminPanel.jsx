import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import AdminAnalytics from '../components/AdminAnalytics';
import Spinner from '../components/Spinner';

function ShopRow({ shop, onToggle, t }) {
  return (
    <div className="bg-white rounded shadow p-3 flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-bold">
          {shop.name}{' '}
          <span className="text-xs text-gray-500">({shop.shopCode})</span>
        </h3>
        <p className="text-xs text-gray-500">{shop.address}</p>
        <p className="text-xs text-gray-500">
          {t('admin.owner')}: {shop.owner?.name} {shop.owner?.phone}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span
          className={`text-xs px-2 py-0.5 rounded ${
            shop.verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
          }`}
        >
          {shop.verified ? t('admin.verified') : t('admin.pendingBadge')}
        </span>
        <button
          onClick={() => onToggle(shop)}
          className={`px-3 py-1 rounded text-sm text-white ${
            shop.verified ? 'bg-red-600' : 'bg-green-700'
          }`}
        >
          {shop.verified ? t('admin.unverify') : t('admin.approve')}
        </button>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const { t, i18n } = useTranslation();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const load = async () => {
    try {
      const res = await api.get('/shops/admin/all');
      setShops(res.data.shops);
    } catch {
      setError(t('admin.failed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async (shop) => {
    setError('');
    try {
      await api.patch(`/shops/${shop._id}/verify`, { verified: !shop.verified });
      await load();
      setRefreshKey((k) => k + 1);
    } catch {
      setError(t('admin.failed'));
    }
  };

   if (loading) return <Spinner />;

  const pending = shops.filter((s) => !s.verified);

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold">{t('admin.title')}</h1>
      {error && <p className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</p>}

      <AdminAnalytics key={`${refreshKey}-${i18n.language}`} />

      <section className="space-y-2">
        <h2 className="font-bold">
          {t('admin.pending')} ({pending.length})
        </h2>
        {pending.length === 0 && <p className="text-gray-500 text-sm">{t('admin.none')}</p>}
        {pending.map((s) => (
          <ShopRow key={s._id} shop={s} onToggle={toggle} t={t} />
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">
          {t('admin.all')} ({shops.length})
        </h2>
        {shops.map((s) => (
          <ShopRow key={s._id} shop={s} onToggle={toggle} t={t} />
        ))}
      </section>
    </div>
  );
}