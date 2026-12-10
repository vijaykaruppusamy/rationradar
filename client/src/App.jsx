import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Spinner from './components/Spinner';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

const ShopDetails = lazy(() => import('./pages/ShopDetails'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const Favourites = lazy(() => import('./pages/Favourites'));

export default function App() {
  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <Suspense fallback={<Spinner />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/shop/:id" element={<ShopDetails />} />
          <Route
            path="/favourites"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <Favourites />
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner"
            element={
              <ProtectedRoute roles={['owner']}>
                <OwnerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
}