import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/axios';
import StatCard from './StatCard';

export default function AdminAnalytics() {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/analytics/admin').then((res) => setData(res.data)).catch(() => {});
  }, []);

  if (!data) return null;

  return (
    <section className="bg-white rounded shadow p-4">
      <h2 className="font-bold mb-3">{t('analytics.title')}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard label={t('analytics.totalShops')} value={data.totalShops} />
        <StatCard label={t('analytics.verified')} value={data.verifiedShops} />
        <StatCard label={t('analytics.pending')} value={data.pendingShops} />
        <StatCard label={t('analytics.customers')} value={data.customers} />
        <StatCard label={t('analytics.owners')} value={data.owners} />
        <StatCard label={t('analytics.openReports')} value={data.openReports} />
      </div>
      <h3 className="text-sm font-medium mt-4 mb-1">{t('analytics.byArea')}</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.areas}>
            <XAxis dataKey="area" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name={t('analytics.count')} fill="#15803d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}