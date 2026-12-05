import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-green-700 text-white px-4 py-3 flex items-center justify-between">
      <Link to="/" className="font-bold text-lg">
        RationRadar
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {user ? (
          <>
            {user.role === 'owner' && <Link to="/owner">My Shop</Link>}
            <span>{user.name}</span>
            <button onClick={handleLogout} className="bg-white text-green-700 px-3 py-1 rounded">
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}