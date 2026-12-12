import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { BellIcon } from './Icons';

const STOCK_ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];

const getStockArrivalItems = (notification) => {
  if (notification.kind === 'stock_arrived' && Array.isArray(notification.items)) {
    return notification.items;
  }

  const match = notification.message.match(/^(?:.*?:\s*)?(.+?)\s+stock\s+vandhuduchu!?$/i);
  if (!match) return null;

  const items = match[1].split(/,\s*/).map((item) => item.trim());
  return items.every((item) => STOCK_ITEMS.includes(item)) ? items : null;
};

export default function NotificationBell() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    const res = await api.get('/users/notifications');
    return res.data.notifications || [];
  }, []);

  useEffect(() => {
    let active = true;
    const sync = async () => {
      try {
        const data = await fetchNotifications();
        if (active) setItems(data);
      } catch {
        /* ignore background polling errors */
      }
    };
    sync();
    const timer = setInterval(sync, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try {
        const data = await fetchNotifications();
        setItems(data);
      } catch {
        /* ignore */
      }
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/users/notifications/read-all');
      setItems((list) => list.map((n) => ({ ...n, read: true })));
    } catch {
      /* ignore */
    }
  };

  const markOne = async (id) => {
    try {
      await api.patch(`/users/notifications/${id}/read`);
      setItems((list) => list.map((n) => (n._id === id ? { ...n, read: true } : n)));
    } catch {
      /* ignore */
    }
  };

  const formatMessage = (notification) => {
    const stockItems = getStockArrivalItems(notification);
    if (!stockItems?.length || !stockItems.every((item) => STOCK_ITEMS.includes(item))) {
      return notification.message;
    }

    return t('notif.stockArrived', {
      items: stockItems.map((item) => t(`items.${item}`)).join(', '),
    });
  };

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={toggle}
        aria-label={t('notif.bell')}
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-800/60 text-white transition hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <BellIcon className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-emerald-700">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label={t('notif.title')}
          className="absolute right-0 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-xl z-[1100]"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-900">{t('notif.title')}</h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
              >
                {t('notif.markAll')}
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">{t('notif.empty')}</p>
            ) : (
              items.map((n) => (
                <div
                  key={n._id}
                  onClick={() => !n.read && markOne(n._id)}
                  className={`p-3.5 text-sm transition ${
                    n.read ? 'bg-white' : 'bg-emerald-50/70 hover:bg-emerald-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-slate-800 leading-snug">{formatMessage(n)}</p>
                    {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {n.shop && (
                      <Link
                        to={`/shop/${n.shop}`}
                        onClick={() => setOpen(false)}
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        {t('fav.view')}
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
