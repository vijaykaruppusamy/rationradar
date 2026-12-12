import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import AdminAnalytics from '../components/AdminAnalytics';
import Spinner from '../components/Spinner';
import { SearchIcon } from '../components/Icons';

function ShopRow({ shop, onToggle, onDelete, t }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-slate-900">{shop.name}</h3>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
            {shop.shopCode}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              shop.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {shop.verified ? t('admin.verified') : t('admin.pendingBadge')}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          {shop.area ? `${shop.area} • ${shop.address}` : shop.address}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          {t('admin.owner')}: {shop.owner?.name} ({shop.owner?.phone})
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onToggle(shop)}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold text-white transition ${
            shop.verified ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-700 hover:bg-emerald-800'
          }`}
        >
          {shop.verified ? t('admin.unverify') : t('admin.approve')}
        </button>
        <button
          type="button"
          onClick={() => onDelete(shop)}
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
        >
          {t('admin.delete')}
        </button>
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const { t } = useTranslation();
  const [shops, setShops] = useState([]);
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const reloadAll = async () => {
    try {
      const [shopsRes, reportsRes] = await Promise.all([
        api.get('/shops/admin/all'),
        api.get('/reports/admin'),
      ]);
      setShops(shopsRes.data.shops || []);
      setReports(reportsRes.data.reports || []);
      setError('');
    } catch {
      setError(t('admin.failed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/shops/admin/all'), api.get('/reports/admin')])
      .then(([shopsRes, reportsRes]) => {
        if (active) {
          setShops(shopsRes.data.shops || []);
          setReports(reportsRes.data.reports || []);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError(t('admin.failed'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  const toggle = async (shop) => {
    setError('');
    try {
      await api.patch(`/shops/${shop._id}/verify`, { verified: !shop.verified });
      await reloadAll();
      setRefreshKey((k) => k + 1);
    } catch {
      setError(t('admin.failed'));
    }
  };

  const removeShop = async (shop) => {
    if (!window.confirm(t('admin.confirmDelete', { name: shop.name }))) return;
    setError('');
    try {
      await api.delete(`/shops/${shop._id}`);
      await reloadAll();
      setRefreshKey((k) => k + 1);
    } catch {
      setError(t('admin.failed'));
    }
  };

  const resolveReport = async (reportId) => {
    setError('');
    try {
      await api.patch(`/reports/${reportId}/resolve`);
      setReports((list) => list.filter((r) => r._id !== reportId));
      setRefreshKey((k) => k + 1);
    } catch {
      setError(t('admin.failed'));
    }
  };

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return shops;
    return shops.filter((s) =>
      `${s.name || ''} ${s.shopCode || ''} ${s.area || ''} ${s.owner?.name || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [shops, search]);

  if (loading) return <Spinner label={t('admin.loading')} />;

  const pending = filteredShops.filter((s) => !s.verified);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('admin.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('admin.subtitle')}</p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <AdminAnalytics refreshTrigger={refreshKey} />

      {/* Search */}
      <div className="relative">
        <label htmlFor="admin-shop-search" className="sr-only">
          {t('admin.searchPlaceholder')}
        </label>
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          id="admin-shop-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('admin.searchPlaceholder')}
          className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      {/* Pending Approvals */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {t('admin.pending')} ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">
            {t('admin.none')}
          </p>
        ) : (
          pending.map((s) => (
            <ShopRow key={s._id} shop={s} onToggle={toggle} onDelete={removeShop} t={t} />
          ))
        )}
      </section>

      {/* Open Community Reports */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {t('admin.reports')} ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">{t('admin.noReports')}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reports.map((r) => (
              <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">
                    {r.shop?.name || 'Shop'}{' '}
                    <span className="text-xs font-normal text-slate-500">({r.shop?.shopCode})</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    {r.user?.name} ({r.user?.phone}) &bull;{' '}
                    <strong className="text-rose-700">{t(`items.${r.item}`)}</strong> &bull;{' '}
                    {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => resolveReport(r._id)}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  {t('admin.resolveReport')}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All Shops */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          {t('admin.all')} ({filteredShops.length})
        </h2>
        {filteredShops.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-500">
            {t('admin.none')}
          </p>
        ) : (
          filteredShops.map((s) => (
            <ShopRow key={s._id} shop={s} onToggle={toggle} onDelete={removeShop} t={t} />
          ))
        )}
      </section>
    </div>
  );
}
