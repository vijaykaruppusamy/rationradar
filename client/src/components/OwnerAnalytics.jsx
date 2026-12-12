import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api/axios';
import StatCard from './StatCard';

const COLORS = { available: '#15803d', low: '#d97706', out: '#dc2626' };

export default function OwnerAnalytics({ refreshTrigger = 0 }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/analytics/owner')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  if (!data) return null;

  const pie = Object.entries(data.stockSummary || {})
    .map(([key, value]) => ({ key, name: t(`status.${key}`), value }))
    .filter((p) => p.value > 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900 mb-4">{t('analytics.title')}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label={t('analytics.views')} value={data.views} tone="emerald" />
        <StatCard label={t('analytics.openReports')} value={data.openReports} tone="amber" />
        <StatCard label={t('analytics.totalReports')} value={data.totalReports} tone="slate" />
        <StatCard label={t('analytics.favourites')} value={data.favourites} tone="rose" />
      </div>

      <h3 className="text-sm font-semibold text-slate-700 mt-5 mb-2">{t('analytics.stockPie')}</h3>
      {pie.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">{t('analytics.noStockData')}</p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pie} dataKey="value" nameKey="name" innerRadius={40} outerRadius={78} paddingAngle={3} label>
                {pie.map((p) => (
                  <Cell key={p.key} fill={COLORS[p.key]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
