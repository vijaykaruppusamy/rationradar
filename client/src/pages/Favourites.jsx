import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Spinner from '../components/Spinner';

export default function Favourites() {
  const { t } = useTranslation();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    api
      .get('/users/favourites')
      .then((res) => setShops(res.data.favourites))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const remove = async (id) => {
    try {
      await api.delete(`/users/favourites/${id}`);
      setShops((list) => list.filter((s) => s._id !== id));
    } catch {
      setError(true);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-3">
      <h1 className="text-2xl font-bold">{t('fav.title')}</h1>
      {error && (
        <p className="bg-red-100 text-red-700 p-2 rounded text-sm">
          {t('common.error')}{' '}
          <button onClick={load} className="underline">{t('common.retry')}</button>
        </p>
      )}
      {!error && shops.length === 0 && <p className="text-gray-500 text-sm">{t('fav.empty')}</p>}
      {shops.map((s) => (
        <div key={s._id} className="bg-white rounded shadow p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold">{s.name}</h3>
            <p className="text-xs text-gray-500">{s.address}</p>
          </div>
          <div className="flex gap-3 text-sm">
            <Link to={`/shop/${s._id}`} className="text-green-700 underline">{t('fav.view')}</Link>
            <button onClick={() => remove(s._id)} className="text-red-600 underline">{t('fav.remove')}</button>
          </div>
        </div>
      ))}
    </div>
  );
}