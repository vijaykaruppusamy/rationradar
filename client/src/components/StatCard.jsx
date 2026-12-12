export default function StatCard({ label, value, tone = 'emerald' }) {
  const tones = {
    emerald: 'text-emerald-700 bg-emerald-50/70 border-emerald-100',
    amber: 'text-amber-700 bg-amber-50/70 border-amber-100',
    rose: 'text-rose-700 bg-rose-50/70 border-rose-100',
    slate: 'text-slate-800 bg-slate-50 border-slate-200',
  };

  return (
    <div className={`rounded-xl border p-3.5 text-center shadow-xs ${tones[tone] || tones.emerald}`}>
      <p className="text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="mt-1 text-xs font-medium text-slate-600">{label}</p>
    </div>
  );
}
