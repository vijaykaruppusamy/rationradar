import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/useAuth';
import { EyeIcon, RadarIcon } from '../components/Icons';

export default function Register() {
  const { register } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    role: 'customer',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const payload = { ...form };
      if (!payload.email.trim()) delete payload.email;
      const user = await register(payload);
      navigate(user.role === 'owner' ? '/owner' : '/');
    } catch (err) {
      setError(err.response?.data?.message || t('register.failed'));
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20';

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <RadarIcon className="w-7 h-7" />
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{t('register.title')}</h1>
          <p className="mt-1.5 text-sm text-slate-600">{t('register.subtitle')}</p>
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
              {t('register.name')}
            </label>
            <input
              id="reg-name"
              className={inputClass}
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={update}
              required
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700">
              {t('register.phone')}
            </label>
            <input
              id="reg-phone"
              className={inputClass}
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="9876543210"
              value={form.phone}
              onChange={update}
              required
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
              {t('register.email')}
            </label>
            <input
              id="reg-email"
              className={inputClass}
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update}
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700">
              {t('register.password')}
            </label>
            <div className="relative mt-1">
              <input
                id="reg-password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                name="password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
                value={form.password}
                onChange={update}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? t('login.hidePassword') : t('login.showPassword')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800"
              >
                <EyeIcon off={showPwd} className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">{t('register.roleLabel')}</span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { key: 'customer', title: t('register.customer'), desc: t('register.customerDesc') },
                { key: 'owner', title: t('register.owner'), desc: t('register.ownerDesc') },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, role: opt.key }))}
                  aria-pressed={form.role === opt.key}
                  className={`rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    form.role === opt.key
                      ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">{opt.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            {busy ? t('register.wait') : t('register.submit')}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          {t('register.haveAccount')}{' '}
          <Link to="/login" className="font-bold text-emerald-700 hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
