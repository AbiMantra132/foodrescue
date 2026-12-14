import React, { useState, useMemo } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Leaf,
  ArrowLeft,
  ArrowRight,
  LockOpen,
  Lock,
  Mail,
  Eye,
  EyeOff,
} from 'lucide-react';
import { loginWithApi, getPostLoginPath } from '../services/auth';
import { Footer } from '../components/layout/Footer';

export function LoginPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(
    typeof state?.email === 'string' ? state.email : searchParams.get('email') || ''
  );
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState({ email: false, password: false });
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEmailValid = useMemo(() => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }, [email]);

  const isPasswordValid = useMemo(() => {
    return password.length >= 8;
  }, [password]);

  const isFormValid = useMemo(() => {
    return isEmailValid && isPasswordValid;
  }, [isEmailValid, isPasswordValid]);

  const handleBlur = (field: 'email' | 'password') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setAuthError(null);

    if (!isFormValid || isSubmitting) return;

    setIsSubmitting(true);
    const authResult = await loginWithApi(email, password, rememberMe);
    setIsSubmitting(false);

    if (!authResult.success || !authResult.session) {
      setAuthError(authResult.error || 'Email atau kata sandi tidak cocok. Silakan coba lagi.');
      return;
    }

    navigate(getPostLoginPath(authResult.session.role, state?.from), { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-[#fcfbf8] text-[#0f172a] antialiased">
      <header className="w-full pt-8 pb-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 sm:px-10 lg:px-12">
          <Link to="/" className="group inline-flex min-h-11 items-center gap-3" aria-label="FoodRescue Beranda">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#15803d] text-white">
              <Leaf className="size-5 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div className="flex flex-col justify-center">
              <span className="font-heading text-xl font-extrabold leading-none tracking-tight text-[#0f172a]">
                FoodRescue
              </span>
              <span className="mt-1 text-xs font-medium leading-none text-[#475569]">
                Portal Masuk Akun
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#475569] transition-colors hover:text-[#0f172a] sm:text-sm"
          >
            <ArrowLeft className="size-4 stroke-[2.2]" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="portal-surface motion-enter w-full max-w-[540px] rounded-3xl p-8 sm:p-11">
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl border border-[#dcfce7] bg-[#ecfdf3] text-[#15803d]">
            <LockOpen className="size-7 stroke-[2.2]" aria-hidden="true" />
          </div>

          <h1 className="font-heading mb-1.5 text-center text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-[26px]">
            Masuk
          </h1>
          <p className="mb-8 text-center text-xs text-[#475569] sm:text-sm">
            Gunakan email dan kata sandi akun FoodRescue Anda.
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-5">
              <label htmlFor="email" className="mb-2 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                Email Organisasi
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#15803d]"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="contoh: operasional@mitra.id"
                  className={`portal-input h-13 pl-12 pr-4 ${
                    touched.email && !isEmailValid ? 'border-rose-500' : ''
                  }`}
                />
              </div>
              {touched.email && !isEmailValid && (
                <p className="mt-1.5 pl-1 text-xs text-rose-600">
                  {!email.trim() ? 'Email organisasi wajib diisi.' : 'Format email tidak valid.'}
                </p>
              )}
            </div>

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-xs font-semibold text-[#0f172a] sm:text-sm">
                  Kata Sandi
                </label>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#15803d]"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder="Masukkan kata sandi"
                  className={`portal-input h-13 pl-12 pr-12 ${
                    touched.password && !isPasswordValid ? 'border-rose-500' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed] hover:text-[#0f172a]"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? (
                    <EyeOff className="size-5" aria-hidden="true" />
                  ) : (
                    <Eye className="size-5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {touched.password && !isPasswordValid && (
                <p className="mt-1.5 pl-1 text-xs text-rose-600">
                  {!password ? 'Kata sandi wajib diisi.' : 'Kata sandi minimal 8 karakter.'}
                </p>
              )}
              {authError && (
                <div
                  role="alert"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
                >
                  <span className="size-2 shrink-0 rounded-full bg-rose-600" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}
            </div>

            <div className="mb-6 flex items-center gap-2.5">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="size-4 rounded border-[#d6d3cb] accent-[#15803d]"
              />
              <label htmlFor="rememberMe" className="select-none text-xs text-[#475569] sm:text-sm">
                Ingat saya di perangkat ini
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rescue-action rescue-action-primary motion-action h-13 w-full text-sm sm:text-base disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Sedang masuk...' : 'Masuk'}</span>
              <ArrowRight className="size-4 stroke-[2.5]" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-8 space-y-2.5 border-t border-[#e6e4dd] pt-5 text-center text-xs sm:text-sm">
            <div>
              <Link
                to="/register/penyedia"
                state={{ from: state?.from }}
                className="font-bold text-[#15803d] underline hover:text-[#166534]"
              >
                Daftar sebagai penyedia
              </Link>
            </div>
            <div>
              <Link
                to="/register/pengelola"
                state={{ from: state?.from }}
                className="font-bold text-[#15803d] underline hover:text-[#166534]"
              >
                Daftar sebagai pengelola
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default LoginPage;
