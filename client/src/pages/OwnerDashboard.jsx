import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';
import ShopForm from '../components/ShopForm';
import OwnerAnalytics from '../components/OwnerAnalytics';
import Spinner from '../components/Spinner';
import { CheckCircleIcon, MapPinIcon } from '../components/Icons';

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const STATUSES = ['available', 'low', 'out'];
const CROWD = ['low', 'medium', 'high'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ACTIVE = {
  available: 'border-emerald-700 bg-emerald-700 text-white shadow-xs',
  low: 'border-amber-500 bg-amber-500 text-white shadow-xs',
  out: 'border-rose-600 bg-rose-600 text-white shadow-xs',
};

const toStockMap = (rows) => {
  const map = {};
  rows.forEach((r) => (map[r.item] = r));
  return map;
};

const toQtyMap = (rows) => {
  const map = {};
  rows.forEach((r) => {
    map[r.item] = r.quantity !== undefined && r.quantity !== null ? String(r.quantity) : '';
  });
  return map;
};

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState(null);
  const [stock, setStock] = useState({});
  const [quantities, setQuantities] = useState({});
  const [reports, setReports] = useState([]);
  const [details, setDetails] = useState({
    address: '',
    area: '',
    open: '09:00',
    close: '17:00',
    holidays: [],
  });
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const flash = (text, isError = false) => {
    if (isError) {
      setErrMsg(text);
      setMsg('');
    } else {
      setMsg(text);
      setErrMsg('');
    }
    setTimeout(() => {
      setMsg('');
      setErrMsg('');
    }, 3500);
  };

  const syncShopState = (s) => {
    setShop(s);
    setDetails({
      address: s.address || '',
      area: s.area || '',
      open: s.timings?.open || '09:00',
      close: s.timings?.close || '17:00',
      holidays: s.holidays || [],
    });
  };

  const fetchDashboard = async () => {
    try {
      const shopRes = await api.get('/shops/my');
      syncShopState(shopRes.data.shop);
      const [stockRes, repRes] = await Promise.all([api.get('/stock/my'), api.get('/reports/my')]);
      setStock(toStockMap(stockRes.data.stock));
      setQuantities(toQtyMap(stockRes.data.stock));
      setReports(repRes.data.reports);
    } catch (err) {
      if (err.response?.status !== 404) flash(t('owner.failed'), true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/shops/my')
      .then(async (shopRes) => {
        if (!active) return;
        syncShopState(shopRes.data.shop);
        const [stockRes, repRes] = await Promise.all([api.get('/stock/my'), api.get('/reports/my')]);
        if (!active) return;
        setStock(toStockMap(stockRes.data.stock));
        setQuantities(toQtyMap(stockRes.data.stock));
        setReports(repRes.data.reports);
      })
      .catch((err) => {
        if (active && err.response?.status !== 404) setErrMsg(t('owner.failed'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t]);

  const showStockFeedback = (data) => {
    if (data.notified > 0) {
      flash(t('owner.notifiedMsg', { count: data.notified }));
    } else if (data.cooldownActive) {
      flash(t('owner.cooldownMsg'));
    } else {
      flash(t('owner.saved'));
    }
  };

  const setStatus = async (item, status) => {
    try {
      const qty = quantities[item];
      const payload = { item, status, ...(qty !== '' && qty !== undefined ? { quantity: Number(qty) } : {}) };
      const res = await api.put('/stock/my', { items: [payload] });
      setStock(toStockMap(res.data.stock));
      setQuantities(toQtyMap(res.data.stock));
      const rep = await api.get('/reports/my');
      setReports(rep.data.reports);
      setRefreshKey((k) => k + 1);
      showStockFeedback(res.data);
    } catch {
      flash(t('owner.failed'), true);
    }
  };

  const saveQuantity = async (item) => {
    const currentStatus = stock[item]?.status || 'out';
    await setStatus(item, currentStatus);
  };

  const stockArrived = async () => {
    try {
      const res = await api.post('/stock/my/arrived', {});
      setStock(toStockMap(res.data.stock));
      setReports([]);
      setRefreshKey((k) => k + 1);
      showStockFeedback(res.data);
    } catch {
      flash(t('owner.failed'), true);
    }
  };

  const updateShop = async (patch) => {
    try {
      const res = await api.put('/shops/my', patch);
      syncShopState(res.data.shop);
      flash(t('owner.saved'));
    } catch (err) {
      flash(err.response?.data?.message || t('owner.failed'), true);
    }
  };

  const saveShopDetails = async (e) => {
    e.preventDefault();
    await updateShop({
      address: details.address,
      area: details.area,
      timings: { open: details.open, close: details.close },
      holidays: details.holidays,
    });
  };

  const updateGps = () => {
    if (!navigator.geolocation) return flash(t('owner.failed'), true);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        updateShop({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => flash(t('owner.failed'), true),
      { timeout: 8000 }
    );
  };

  const toggleHoliday = (day) => {
    setDetails((prev) => ({
      ...prev,
      holidays: prev.holidays.includes(day)
        ? prev.holidays.filter((d) => d !== day)
        : [...prev.holidays, day],
    }));
  };

  const resolveReport = async (reportId) => {
    try {
      await api.patch(`/reports/${reportId}/resolve`);
      setReports((list) => list.filter((r) => r._id !== reportId));
      setRefreshKey((k) => k + 1);
      flash(t('owner.saved'));
    } catch {
      flash(t('owner.failed'), true);
    }
  };

  if (loading) return <Spinner label={t('owner.loading')} />;

  if (!shop) {
    return (
      <div className="px-4 py-6 sm:px-6">
        <ShopForm
          onCreated={(s) => {
            syncShopState(s);
            fetchDashboard();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {shop.shopCode}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                shop.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {shop.verified && <CheckCircleIcon className="w-3.5 h-3.5" />}
              {shop.verified ? t('owner.verifiedBadge') : t('owner.pendingBadge')}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{shop.name}</h1>
          <p className="text-sm text-slate-600">{t('owner.welcome', { name: user.name })}</p>
        </div>

        {shop.verified && (
          <Link
            to={`/shop/${shop._id}`}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            {t('fav.view')} &rarr;
          </Link>
        )}
      </div>

      {!shop.verified && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t('owner.pendingNote')}
        </p>
      )}
      {msg && (
        <p role="status" aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {msg}
        </p>
      )}
      {errMsg && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {errMsg}
        </p>
      )}

      {/* Live Stock Manager */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('owner.stockTitle')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('owner.stockHint')}</p>
          </div>
          <button
            type="button"
            onClick={stockArrived}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            {t('owner.arrived')}
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {ITEMS.map((item) => {
            const current = stock[item]?.status || 'out';
            return (
              <div key={item} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-base font-bold text-slate-900">{t(`items.${item}`)}</span>
                  {stock[item] && (
                    <span className="block text-xs text-slate-500">
                      {t('owner.updated')}: {new Date(stock[item].updatedAt).toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label={`${t(`items.${item}`)} ${t('owner.quantityPlaceholder')}`}
                      placeholder={t('owner.quantityPlaceholder')}
                      value={quantities[item] ?? ''}
                      onChange={(e) => setQuantities((q) => ({ ...q, [item]: e.target.value }))}
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs tabular-nums focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveQuantity(item)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {t('owner.saveQty')}
                    </button>
                  </div>

                  <div className="flex gap-1">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatus(item, s)}
                        aria-pressed={current === s}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                          current === s ? ACTIVE[s] : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {t(`status.${s}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Crowd, Closed & Timings Editor */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{t('owner.crowdTitle')}</h2>
          <button
            type="button"
            onClick={updateGps}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <MapPinIcon className="w-3.5 h-3.5" />
            {t('owner.useLocation')}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5">
          <div className="flex flex-wrap gap-2">
            {CROWD.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateShop({ crowdLevel: c })}
                aria-pressed={shop.crowdLevel === c}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                  shop.crowdLevel === c
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t(`crowd.${c}`)}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={shop.isClosedToday}
              onChange={(e) => updateShop({ isClosedToday: e.target.checked })}
              className="h-4 w-4 rounded accent-rose-600"
            />
            {t('owner.closedToday')}
          </label>
        </div>

        <form onSubmit={saveShopDetails} className="space-y-3 border-t border-slate-100 pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-area" className="block text-xs font-semibold text-slate-700">
                {t('owner.area')}
              </label>
              <input
                id="edit-area"
                value={details.area}
                onChange={(e) => setDetails((d) => ({ ...d, area: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-address" className="block text-xs font-semibold text-slate-700">
                {t('owner.address')}
              </label>
              <input
                id="edit-address"
                value={details.address}
                onChange={(e) => setDetails((d) => ({ ...d, address: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-open" className="block text-xs font-semibold text-slate-700">
                {t('owner.openTime')}
              </label>
              <input
                id="edit-open"
                type="time"
                value={details.open}
                onChange={(e) => setDetails((d) => ({ ...d, open: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-close" className="block text-xs font-semibold text-slate-700">
                {t('owner.closeTime')}
              </label>
              <input
                id="edit-close"
                type="time"
                value={details.close}
                onChange={(e) => setDetails((d) => ({ ...d, close: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">{t('owner.holidays')}</span>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((day) => {
                const active = details.holidays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleHoliday(day)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t(`days.${day}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            {t('owner.saveDetails')}
          </button>
        </form>
      </section>

      {/* Customer Reports */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">
          {t('owner.reportsTitle')} ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-500">{t('owner.noReports')}</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {reports.map((r) => (
              <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-slate-800">
                    <span className="font-semibold">{r.user?.name}</span> {t('owner.reportedOut')}:{' '}
                    <strong className="text-rose-700">{t(`items.${r.item}`)}</strong>
                  </p>
                  <span className="block text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={() => resolveReport(r._id)}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  {t('owner.resolve')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OwnerAnalytics refreshTrigger={refreshKey} />
    </div>
  );
}
