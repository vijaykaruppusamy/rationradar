import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register(form);
      navigate(user.role === 'owner' ? '/owner' : '/');
    } catch (err) {
      setError(err.response?.data?.message || t('register.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-10 p-6 bg-white rounded shadow">
      <h1 className="text-xl font-bold mb-4">{t('register.title')}</h1>
      {error && <p className="bg-red-100 text-red-700 p-2 rounded mb-3 text-sm">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <input className="w-full border rounded p-2" name="name" placeholder={t('register.name')}
          value={form.name} onChange={update} required />
        <input className="w-full border rounded p-2" name="phone" placeholder={t('register.phone')}
          value={form.phone} onChange={update} required />
        <input className="w-full border rounded p-2" name="password" type="password"
          placeholder={t('register.password')} value={form.password} onChange={update} required />
        <select className="w-full border rounded p-2" name="role" value={form.role} onChange={update}>
          <option value="customer">{t('register.customer')}</option>
          <option value="owner">{t('register.owner')}</option>
        </select>
        <button disabled={busy}
          className="w-full bg-green-700 text-white p-2 rounded disabled:opacity-50">
          {busy ? t('register.wait') : t('register.submit')}
        </button>
      </form>
      <p className="text-sm mt-4">
        {t('register.haveAccount')}{' '}
        <Link to="/login" className="text-green-700 underline">
          {t('nav.login')}
        </Link>
      </p>
    </div>
  );
}