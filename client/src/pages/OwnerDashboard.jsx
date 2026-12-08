import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ShopForm from '../components/ShopForm';
import OwnerAnalytics from '../components/OwnerAnalytics';

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const STATUSES = ['available', 'low', 'out'];
const CROWD = ['low', 'medium', 'high'];
const ACTIVE = {
  available: 'bg-green-600 text-white',
  low: 'bg-yellow-500 text-white',
  out: 'bg-red-600 text-white',
};

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState(null);
  const [stock, setStock] = useState({});
  const [reports, setReports] = useState([]);
  const [msg, setMsg] = useState('');

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 2000);
  };

  const toStockMap = (rows) => {
    const map = {};
    rows.forEach((r) => (map[r.item] = r));
    return map;
  };

  const loadAll = async () => {
    try {
      const shopRes = await api.get('/shops/my');
      setShop(shopRes.data.shop);
      const [stockRes, repRes] = await Promise.all([
        api.get('/stock/my'),
        api.get('/reports/my'),
      ]);
      setStock(toStockMap(stockRes.data.stock));
      setReports(repRes.data.reports);
    } catch (err) {
      if (err.response?.status !== 404) flash(t('owner.failed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setStatus = async (item, status) => {
    try {
      const res = await api.put('/stock/my', { items: [{ item, status }] });
      setStock(toStockMap(res.data.stock));
      const rep = await api.get('/reports/my');
      setReports(rep.data.reports);
      flash(t('owner.saved'));
    } catch {
      flash(t('owner.failed'));
    }
  };

  const stockArrived = async () => {
    try {
      const res = await api.post('/stock/my/arrived', {});
      setStock(toStockMap(res.data.stock));
      setReports([]);
      flash(t('owner.saved'));
    } catch {
      flash(t('owner.failed'));
    }
  };

  const updateShop = async (patch) => {
    try {
      const res = await api.put('/shops/my', patch);
      setShop(res.data.shop);
      flash(t('owner.saved'));
    } catch {
      flash(t('owner.failed'));
    }
  };

  if (loading) return <p className="p-6">{t('owner.loading')}</p>;

  if (!shop) {
    return (
      <div className="p-4 sm:p-6">
        <ShopForm onCreated={(s) => { setShop(s); loadAll(); }} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{shop.name}</h1>
        <p className="text-gray-600 text-sm">{t('owner.welcome', { name: user.name })}</p>
      </div>

      {!shop.verified && (
        <p className="bg-yellow-100 text-yellow-800 p-3 rounded text-sm">{t('owner.pendingNote')}</p>
      )}
      {msg && <p className="bg-green-100 text-green-800 p-2 rounded text-sm">{msg}</p>}

      <section className="bg-white rounded shadow p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-bold">{t('owner.stockTitle')}</h2>
          <button onClick={stockArrived} className="bg-green-700 text-white px-3 py-1 rounded text-sm">
            {t('owner.arrived')}
          </button>
        </div>
        <div className="space-y-3">
          {ITEMS.map((item) => {
            const current = stock[item]?.status || 'out';
            return (
              <div key={item} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium">{t(`items.${item}`)}</span>
                  {stock[item] && (
                    <span className="block text-xs text-gray-500">
                      {t('owner.updated')}: {new Date(stock[item].updatedAt).toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="flex gap-1">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatus(item, s)}
                      className={`px-3 py-1 rounded text-sm border ${
                        current === s ? ACTIVE[s] : 'bg-white text-gray-700'
                      }`}
                    >
                      {t(`status.${s}`)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white rounded shadow p-4">
        <h2 className="font-bold mb-3">{t('owner.crowdTitle')}</h2>
        <div className="flex gap-2 mb-3">
          {CROWD.map((c) => (
            <button
              key={c}
              onClick={() => updateShop({ crowdLevel: c })}
              className={`px-3 py-1 rounded text-sm border ${
                shop.crowdLevel === c ? 'bg-green-700 text-white' : 'bg-white text-gray-700'
              }`}
            >
              {t(`crowd.${c}`)}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={shop.isClosedToday}
            onChange={(e) => updateShop({ isClosedToday: e.target.checked })}
          />
          {t('owner.closedToday')}
        </label>
      </section>

      <section className="bg-white rounded shadow p-4">
        <h2 className="font-bold mb-3">{t('owner.reportsTitle')}</h2>
        {reports.length === 0 ? (
          <p className="text-gray-500 text-sm">{t('owner.noReports')}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {reports.map((r) => (
              <li key={r._id} className="border-b pb-1">
                {r.user?.name} {t('owner.reportedOut')}: <b>{t(`items.${r.item}`)}</b>
                <span className="block text-xs text-gray-500">
                  {new Date(r.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <OwnerAnalytics key={i18n.language} />
    </div>
  );
}