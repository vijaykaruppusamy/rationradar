import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { MapPinIcon } from './Icons';

export default function ShopForm({ onCreated }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    shopCode: '',
    name: '',
    address: '',
    area: '',
    latitude: '',
    longitude: '',
    open: '09:00',
    close: '17:00',
  });
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const useLocation = () => {
    if (!navigator.geolocation) {
      setError(t('owner.failed'));
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(5),
          longitude: pos.coords.longitude.toFixed(5),
        }));
        setLocating(false);
      },
      () => {
        setError(t('owner.failed'));
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/shops', {
        shopCode: form.shopCode,
        name: form.name,
        address: form.address,
        area: form.area,
        latitude: form.latitude,
        longitude: form.longitude,
        timings: { open: form.open, close: form.close },
      });
      onCreated(res.data.shop);
    } catch (err) {
      setError(err.response?.data?.message || t('owner.failed'));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20';

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-900">{t('owner.noShopTitle')}</h2>
        <p className="mt-1 text-sm text-slate-600">{t('owner.noShopSubtitle')}</p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shopCode" className="block text-xs font-semibold text-slate-700">
            {t('owner.shopCode')} *
          </label>
          <input
            id="shopCode"
            className={inputClass}
            name="shopCode"
            placeholder="MDU-AN-001"
            value={form.shopCode}
            onChange={update}
            required
          />
        </div>
        <div>
          <label htmlFor="area" className="block text-xs font-semibold text-slate-700">
            {t('owner.area')}
          </label>
          <input
            id="area"
            className={inputClass}
            name="area"
            placeholder="Anna Nagar"
            value={form.area}
            onChange={update}
          />
        </div>
      </div>

      <div>
        <label htmlFor="shopName" className="block text-xs font-semibold text-slate-700">
          {t('owner.shopName')} *
        </label>
        <input
          id="shopName"
          className={inputClass}
          name="name"
          placeholder="TNCSC Fair Price Shop"
          value={form.name}
          onChange={update}
          required
        />
      </div>

      <div>
        <label htmlFor="address" className="block text-xs font-semibold text-slate-700">
          {t('owner.address')} *
        </label>
        <input
          id="address"
          className={inputClass}
          name="address"
          value={form.address}
          onChange={update}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="openTime" className="block text-xs font-semibold text-slate-700">
            {t('owner.openTime')}
          </label>
          <input id="openTime" type="time" name="open" className={inputClass} value={form.open} onChange={update} />
        </div>
        <div>
          <label htmlFor="closeTime" className="block text-xs font-semibold text-slate-700">
            {t('owner.closeTime')}
          </label>
          <input id="closeTime" type="time" name="close" className={inputClass} value={form.close} onChange={update} />
        </div>
      </div>

      <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 space-y-3">
        <button
          type="button"
          onClick={useLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <MapPinIcon className="w-3.5 h-3.5" />
          {locating ? t('owner.locating') : t('owner.useLocation')}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="latitude" className="block text-xs font-semibold text-slate-700">
              {t('owner.latitude')} *
            </label>
            <input
              id="latitude"
              className={inputClass}
              name="latitude"
              placeholder="9.9252"
              value={form.latitude}
              onChange={update}
              required
            />
          </div>
          <div>
            <label htmlFor="longitude" className="block text-xs font-semibold text-slate-700">
              {t('owner.longitude')} *
            </label>
            <input
              id="longitude"
              className={inputClass}
              name="longitude"
              placeholder="78.1198"
              value={form.longitude}
              onChange={update}
              required
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        {busy ? t('owner.creating') : t('owner.createShop')}
      </button>
    </form>
  );
}
