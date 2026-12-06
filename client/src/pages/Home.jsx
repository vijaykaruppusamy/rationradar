import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/axios';
import ShopCard from '../components/ShopCard';

// Fix default marker icons with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const MADURAI = { lat: 9.9252, lng: 78.1198 };
const RADII = [1, 3, 5, 10];

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [center, map]);
  return null;
}

export default function Home() {
  const { t } = useTranslation();
  const [pos, setPos] = useState(null);
  const [usedDefault, setUsedDefault] = useState(false);
  const [radius, setRadius] = useState(5);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  // Get location once
  useEffect(() => {
    if (!navigator.geolocation) {
      setPos(MADURAI);
      setUsedDefault(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {
        setPos(MADURAI);
        setUsedDefault(true);
      },
      { timeout: 8000 }
    );
  }, []);

  // Fetch shops when position or radius changes
  useEffect(() => {
    if (!pos) return;
    setLoading(true);
    api
      .get('/shops/nearby', { params: { lat: pos.lat, lng: pos.lng, radius } })
      .then((res) => setShops(res.data.shops))
      .catch(() => setShops([]))
      .finally(() => setLoading(false));
  }, [pos, radius]);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold">{t('home.title')}</h1>
      <p className="text-gray-600 text-sm mt-1">{t('home.subtitle')}</p>

      {!pos && <p className="mt-3 text-sm">{t('home.locating')}</p>}
      {usedDefault && (
        <p className="mt-3 text-sm bg-yellow-100 text-yellow-800 p-2 rounded">{t('home.defaultLoc')}</p>
      )}

      <div className="flex items-center gap-2 mt-3 text-sm">
        <span>{t('home.radius')}:</span>
        {RADII.map((r) => (
          <button
            key={r}
            onClick={() => setRadius(r)}
            className={`px-3 py-1 rounded border ${
              radius === r ? 'bg-green-700 text-white' : 'bg-white text-gray-700'
            }`}
          >
            {r} km
          </button>
        ))}
      </div>

      {pos && (
        <div className="mt-4 h-72 sm:h-96 rounded overflow-hidden shadow">
          <MapContainer center={[pos.lat, pos.lng]} zoom={13} className="h-full w-full">
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Recenter center={pos} />
            <Circle
              center={[pos.lat, pos.lng]}
              radius={radius * 1000}
              pathOptions={{ color: 'green', fillOpacity: 0.05 }}
            />
            {shops.map((s) => (
              <Marker
                key={s.id}
                position={[s.location.coordinates[1], s.location.coordinates[0]]}
                eventHandlers={{ click: () => setSelected(s.id) }}
              >
                <Popup>
                  <b>{s.name}</b>
                  <br />
                  {s.distanceKm} km, {s.availableCount}/5
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}

      <div className="mt-4 space-y-3">
        {loading && pos && <p className="text-sm">{t('home.loading')}</p>}
        {!loading && shops.length === 0 && pos && (
          <p className="text-gray-500 text-sm">{t('home.none')}</p>
        )}
        {shops.map((s) => (
          <ShopCard key={s.id} shop={s} selected={selected === s.id} onSelect={setSelected} />
        ))}
      </div>
    </div>
  );
}