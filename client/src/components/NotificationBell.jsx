import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';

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

  const load = useCallback(async () => {
    try {
      const res = await api.get('/users/notifications');
      setItems(res.data.notifications);
    } catch {
      /* ignore */
    }
  }, []);

  // Load now + refresh every 30 seconds
  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const onClick = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const toggle = () => {
    if (!open) load();
    setOpen(!open);
  };

  const markAll = async () => {
    try {
      await api.patch('/users/notifications/read-all');
      setItems((list) => list.map((n) => ({ ...n, read: true })));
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
        onClick={toggle}
        aria-label={t('notif.bell')}
        className="relative text-lg leading-none px-1"
      >
        {'\u{1F514}'}
        {unread > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[10px] rounded-full min-w-4 h-4 px-1 flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 max-w-[85vw] bg-white text-gray-800 rounded shadow-lg z-[1000]">
          <div className="flex items-center justify-between p-3 border-b">
            <b className="text-sm">{t('notif.title')}</b>
            {unread > 0 && (
              <button onClick={markAll} className="text-xs text-green-700 underline">
                {t('notif.markAll')}
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-3 text-sm text-gray-500">{t('notif.empty')}</p>
            ) : (
              items.map((n) => (
                <div
                  key={n._id}
                  className={`p-3 text-sm border-b last:border-b-0 ${
                    n.read ? 'bg-white' : 'bg-green-50'
                  }`}
                >
                  <p>{formatMessage(n)}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}