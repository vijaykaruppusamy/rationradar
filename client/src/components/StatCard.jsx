export default function StatCard({ label, value }) {
  return (
    <div className="bg-white rounded shadow p-3 text-center">
      <p className="text-2xl font-bold text-green-700">{value}</p>
      <p className="text-xs text-gray-600 mt-1">{label}</p>
    </div>
  );
}