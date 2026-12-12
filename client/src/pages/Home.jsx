import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/axios';
import ShopCard from '../components/ShopCard';
import Spinner from '../components/Spinner';
import { MapPinIcon, SearchIcon } from '../components/Icons';

// Keep default icon fallback configured
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: '/marker-icon.png',
  iconRetinaUrl: '/marker-icon-2x.png',
  shadowUrl: '/marker-shadow.png',
});

const MADURAI = { lat: 9.9252, lng: 78.1198 };
const RADII = [1, 3, 5, 10, 25];
const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];

const makeShopPin = (shop, isSelected) => {
  const color = shop.isClosedToday
    ? '#dc2626'
    : shop.availableCount >= 3
      ? '#15803d'
      : shop.availableCount >= 1
        ? '#d97706'
        : '#dc2626';
  const size = isSelected ? 34 : 28;
  const ring = isSelected ? 'box-shadow:0 0 0 4px rgba(21,128,61,0.35);' : '';

  return L.divIcon({
    className: 'custom-shop-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #ffffff;color:#ffffff;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;${ring}box-shadow:0 4px 10px rgba(0,0,0,0.25);">${shop.availableCount ?? 0}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
};

const userPin = L.divIcon({
  className: 'custom-user-pin',
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(37,99,235,0.22);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [center, map]);
  return null;
}

export default function Home() {
  const { t } = useTranslation();
  const [pos, setPos] = useState(() => (navigator.geolocation ? null : MADURAI));
  const [usedDefault, setUsedDefault] = useState(() => !navigator.geolocation);
  const [radius, setRadius] = useState(5);
  const [itemFilter, setItemFilter] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [browseAll, setBrowseAll] = useState(false);
  const [viewMode, setViewMode] = useState('both'); // 'both' | 'map' | 'list'
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) return;

    let active = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (active) {
          setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
          setUsedDefault(false);
        }
      },
      () => {
        if (active) {
          setPos(MADURAI);
          setUsedDefault(true);
        }
      },
      { timeout: 8000 }
    );

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!pos && !browseAll) return;

    let active = true;
    const req = browseAll
      ? api.get('/shops')
      : api.get('/shops/nearby', { params: { lat: pos.lat, lng: pos.lng, radius } });

    req
      .then((res) => {
        if (active) {
          setShops(res.data.shops || []);
          setError(false);
        }
      })
      .catch(() => {
        if (active) {
          setShops([]);
          setError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pos, radius, browseAll]);

  const requestGps = () => {
    if (!navigator.geolocation) {
      setPos(MADURAI);
      setUsedDefault(true);
      setBrowseAll(false);
      return;
    }
    setLoading(true);
    setBrowseAll(false);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setUsedDefault(false);
      },
      () => {
        setPos(MADURAI);
        setUsedDefault(true);
        setLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const selectMadurai = () => {
    setLoading(true);
    setBrowseAll(false);
    setUsedDefault(false);
    setPos(MADURAI);
  };

  const changeRadius = (r) => {
    setLoading(true);
    setBrowseAll(false);
    setRadius(r);
  };

  const toggleBrowseAll = () => {
    setLoading(true);
    setBrowseAll((prev) => !prev);
  };

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      if (openOnly && s.isClosedToday) return false;
      if (itemFilter && s.stock?.[itemFilter]?.status === 'out') return false;
      if (q) {
        const hay = `${s.name || ''} ${s.area || ''} ${s.address || ''} ${s.shopCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [shops, openOnly, itemFilter, search]);

  const mapCenter = useMemo(() => {
    if (browseAll && filteredShops[0]?.location?.coordinates) {
      return {
        lat: filteredShops[0].location.coordinates[1],
        lng: filteredShops[0].location.coordinates[0],
      };
    }
    return pos || MADURAI;
  }, [browseAll, filteredShops, pos]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 space-y-5">
      {/* Hero & Search Controls */}
      <section className="rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-700 p-5 sm:p-7 text-white shadow-md">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-emerald-50 ring-1 ring-white/20">
              {t('home.badge')}
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight">{t('home.title')}</h1>
            <p className="mt-1.5 text-sm sm:text-base text-emerald-50/90">{t('home.subtitle')}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestGps}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 shadow-xs transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <MapPinIcon className="w-4 h-4" />
              {t('home.useMyLocation')}
            </button>
            <button
              type="button"
              onClick={selectMadurai}
              className="rounded-xl border border-white/35 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {t('home.useMadurai')}
            </button>
            <button
              type="button"
              onClick={toggleBrowseAll}
              aria-pressed={browseAll}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                browseAll
                  ? 'border-amber-300 bg-amber-400 text-slate-900 font-bold'
                  : 'border-white/35 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {t('home.browseAll')}
            </button>
          </div>
        </div>

        <div className="mt-5 relative">
          <label htmlFor="shop-search" className="sr-only">
            {t('home.searchLabel')}
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            id="shop-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('home.searchPlaceholder')}
            className="w-full rounded-2xl border border-white/20 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-300"
          />
        </div>
      </section>

      {!pos && !browseAll && (
        <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {t('home.locating')}
        </p>
      )}
      {usedDefault && !browseAll && (
        <p role="status" className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm font-medium text-amber-900">
          {t('home.defaultLoc')}
        </p>
      )}

      {/* Filter Bar */}
      <section aria-label="Filters" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!browseAll && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-600 mr-1">{t('home.radius')}:</span>
              {RADII.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => changeRadius(r)}
                  aria-pressed={radius === r}
                  className={`rounded-full px-3 py-1.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    radius === r
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {r} km
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-700"
              />
              {t('home.openOnly')}
            </label>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs lg:hidden">
              {['both', 'map', 'list'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    viewMode === mode ? 'bg-white text-emerald-800 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t(`home.view${mode.charAt(0).toUpperCase() + mode.slice(1)}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs border-t border-slate-100 pt-3">
          <span className="font-semibold text-slate-600 mr-1">{t('home.filterItem')}:</span>
          <button
            type="button"
            onClick={() => setItemFilter('')}
            aria-pressed={itemFilter === ''}
            className={`rounded-full px-3 py-1.5 font-semibold transition ${
              itemFilter === '' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {t('home.allItems')}
          </button>
          {ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setItemFilter((prev) => (prev === item ? '' : item))}
              aria-pressed={itemFilter === item}
              className={`rounded-full px-3 py-1.5 font-semibold transition ${
                itemFilter === item
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t(`items.${item}`)}
            </button>
          ))}
          <span className="ml-auto text-xs font-semibold text-slate-500">
            {t('home.shopsCount', { count: filteredShops.length })}
          </span>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {t('home.error')}
        </div>
      )}

      {/* Map + Shop Cards Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {(viewMode === 'both' || viewMode === 'map') && (pos || browseAll) && (
          <div className="lg:col-span-5 lg:order-2">
            <div className="lg:sticky lg:top-20 h-72 sm:h-96 lg:h-[560px] rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              <MapContainer center={[mapCenter.lat, mapCenter.lng]} zoom={browseAll ? 12 : 13} className="h-full w-full">
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Recenter center={mapCenter} />
                {!browseAll && pos && (
                  <>
                    <Circle
                      center={[pos.lat, pos.lng]}
                      radius={radius * 1000}
                      pathOptions={{ color: '#15803d', fillColor: '#22c55e', fillOpacity: 0.06, weight: 1.5 }}
                    />
                    <Marker position={[pos.lat, pos.lng]} icon={userPin}>
                      <Popup>{t('home.youAreHere')}</Popup>
                    </Marker>
                  </>
                )}
                {filteredShops.map((s) => (
                  <Marker
                    key={s.id}
                    position={[s.location.coordinates[1], s.location.coordinates[0]]}
                    icon={makeShopPin(s, selected === s.id)}
                    eventHandlers={{ click: () => setSelected(s.id) }}
                  >
                    <Popup>
                      <div className="min-w-44 space-y-1.5 text-xs">
                        <p className="font-bold text-slate-900 text-sm">{s.name}</p>
                        <p className="text-slate-600">
                          {s.distanceKm !== undefined ? `${s.distanceKm} ${t('shops.away')} • ` : ''}
                          {s.availableCount}/5 {t('shops.available')}
                        </p>
                        <Link
                          to={`/shop/${s.id}`}
                          className="inline-block font-bold text-emerald-700 hover:underline"
                        >
                          {t('shops.details')} &rarr;
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </div>
        )}

        {(viewMode === 'both' || viewMode === 'list') && (
          <div className="lg:col-span-7 lg:order-1 space-y-3">
            {loading && <Spinner label={t('home.loading')} />}

            {!loading && filteredShops.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
                <p className="text-sm font-medium text-slate-600">{t('home.none')}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {!browseAll && radius < 25 && (
                    <button
                      type="button"
                      onClick={() => changeRadius(25)}
                      className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      {t('home.expandRadius')}
                    </button>
                  )}
                  {(itemFilter || openOnly || search) && (
                    <button
                      type="button"
                      onClick={() => {
                        setItemFilter('');
                        setOpenOnly(false);
                        setSearch('');
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {t('home.clearFilters')}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!loading &&
              filteredShops.map((s) => (
                <ShopCard key={s.id} shop={s} selected={selected === s.id} onSelect={setSelected} />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
