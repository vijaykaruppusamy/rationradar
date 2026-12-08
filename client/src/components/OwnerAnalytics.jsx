import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api/axios';
import StatCard from './StatCard';

const COLORS = { available: '#16a34a', low: '#eab308', out: '#dc2626' };

export default function OwnerAnalytics() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/analytics/owner').then((res) => setData(res.data)).catch(() => {});
  }, []);

  if (!data) return null;

  const pie = Object.entries(data.stockSummary)
    .map(([key, value]) => ({ key, name: t(`status.${key}`), value }))
    .filter((p) => p.value > 0);

  return (
    <section className="bg-white rounded shadow p-4">
      <h2 className="font-bold mb-3">{t('analytics.title')}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label={t('analytics.views')} value={data.views} />
        <StatCard label={t('analytics.openReports')} value={data.openReports} />
        <StatCard label={t('analytics.totalReports')} value={data.totalReports} />
        <StatCard label={t('analytics.favourites')} value={data.favourites} />
      </div>
      <h3 className="text-sm font-medium mt-4 mb-1">{t('analytics.stockPie')}</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={pie} dataKey="value" nameKey="name" outerRadius={80} label>
              {pie.map((p) => (
                <Cell key={p.key} fill={COLORS[p.key]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}