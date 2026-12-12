import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import Spinner from '../components/Spinner';
import ShopCard from '../components/ShopCard';

export default function Favourites() {
  const { t } = useTranslation();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchFavourites = async () => {
    try {
      const res = await api.get('/users/favourites');
      setShops(res.data.favourites || []);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/users/favourites')
      .then((res) => {
        if (active) {
          setShops(res.data.favourites || []);
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const retryLoad = () => {
    setLoading(true);
    setError(false);
    fetchFavourites();
  };

  const remove = async (id) => {
    try {
      await api.delete(`/users/favourites/${id}`);
      setShops((list) => list.filter((s) => s._id !== id));
    } catch {
      setError(true);
    }
  };

  if (loading) return <Spinner label={t('common.loading')} />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t('fav.title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('fav.subtitle')}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {t('common.error')}{' '}
          <button type="button" onClick={retryLoad} className="font-bold underline ml-1">
            {t('common.retry')}
          </button>
        </div>
      )}

      {!error && shops.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">{t('fav.empty')}</p>
          <Link
            to="/"
            className="inline-block rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            {t('fav.explore')}
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {shops.map((s) => (
          <div key={s._id} className="space-y-1.5">
            <ShopCard shop={s} />
            <div className="flex justify-end px-1">
              <button
                type="button"
                onClick={() => remove(s._id)}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
              >
                {t('fav.remove')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
