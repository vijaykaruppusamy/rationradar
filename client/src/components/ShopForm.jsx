import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';

export default function ShopForm({ onCreated }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    shopCode: '', name: '', address: '', area: '', latitude: '', longitude: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const useLocation = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) =>
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(5),
          longitude: pos.coords.longitude.toFixed(5),
        })),
      () => setError(t('owner.failed'))
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/shops', form);
      onCreated(res.data.shop);
    } catch (err) {
      setError(err.response?.data?.message || t('owner.failed'));
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full border rounded p-2';

  return (
    <form onSubmit={submit} className="bg-white rounded shadow p-4 space-y-3 max-w-md">
      <h2 className="font-bold text-lg">{t('owner.noShopTitle')}</h2>
      {error && <p className="bg-red-100 text-red-700 p-2 rounded text-sm">{error}</p>}
      <input className={input} name="shopCode" placeholder={t('owner.shopCode')} value={form.shopCode} onChange={update} required />
      <input className={input} name="name" placeholder={t('owner.shopName')} value={form.name} onChange={update} required />
      <input className={input} name="address" placeholder={t('owner.address')} value={form.address} onChange={update} required />
      <input className={input} name="area" placeholder={t('owner.area')} value={form.area} onChange={update} />
      <button type="button" onClick={useLocation} className="text-sm text-green-700 underline">
        {t('owner.useLocation')}
      </button>
      <div className="flex gap-2">
        <input className={input} name="latitude" placeholder={t('owner.latitude')} value={form.latitude} onChange={update} required />
        <input className={input} name="longitude" placeholder={t('owner.longitude')} value={form.longitude} onChange={update} required />
      </div>
      <button disabled={busy} className="w-full bg-green-700 text-white p-2 rounded disabled:opacity-50">
        {t('owner.createShop')}
      </button>
    </form>
  );
}