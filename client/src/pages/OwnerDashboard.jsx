import { useAuth } from '../context/AuthContext';

export default function OwnerDashboard() {
  const { user } = useAuth();
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Owner Dashboard</h1>
      <p className="text-gray-600 mt-2">Welcome, {user.name}. Stock controls Day 9 la varum.</p>
    </div>
  );
}