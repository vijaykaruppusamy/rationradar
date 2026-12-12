import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../api/axios';
import StatCard from './StatCard';

export default function AdminAnalytics({ refreshTrigger = 0 }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/analytics/admin')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  if (!data) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900 mb-4">{t('analytics.title')}</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label={t('analytics.totalShops')} value={data.totalShops} tone="slate" />
        <StatCard label={t('analytics.verified')} value={data.verifiedShops} tone="emerald" />
        <StatCard label={t('analytics.pending')} value={data.pendingShops} tone="amber" />
        <StatCard label={t('analytics.customers')} value={data.customers} tone="emerald" />
        <StatCard label={t('analytics.owners')} value={data.owners} tone="slate" />
        <StatCard label={t('analytics.openReports')} value={data.openReports} tone="rose" />
      </div>

      <h3 className="text-sm font-semibold text-slate-700 mt-6 mb-2">{t('analytics.byArea')}</h3>
      {!data.areas?.length ? (
        <p className="text-sm text-slate-500 py-6 text-center">{t('analytics.noAreaData')}</p>
      ) : (
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.areas} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="area" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Bar dataKey="count" name={t('analytics.count')} fill="#15803d" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
