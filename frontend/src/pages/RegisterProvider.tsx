import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Leaf,
  ArrowLeft,
  ArrowRight,
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  LockOpen,
  Shield,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react';
import { registerWithApi, type Role } from '../services/auth';
import { Footer } from '../components/layout/Footer';
import { LocationMap } from '../components/map/LocationMap';

export interface RegisterFlowProps {
  role: Exclude<Role, 'admin'>;
}

export function RegisterFlow({ role: activeRole }: RegisterFlowProps) {
  const navigate = useNavigate();
  const { state } = useLocation();

  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    latitude: null as number | null,
    longitude: null as number | null,
    description: '',
    password: '',
    confirmPassword: '',
    agreement: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touchedStep1, setTouchedStep1] = useState(false);
  const [touchedStep2, setTouchedStep2] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationError, setRegistrationError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const isEmailValid = useMemo(() => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim());
  }, [formData.email]);

  const isPhoneValid = useMemo(() => {
    const cleanPhone = formData.phone.replace(/[^0-9]/g, '');
    return cleanPhone.length >= 10;
  }, [formData.phone]);

  const isStep1Valid = useMemo(() => {
    return (
      formData.name.trim().length >= 2 &&
      isEmailValid &&
      isPhoneValid &&
      formData.address.trim().length >= 5
    );
  }, [formData.name, isEmailValid, isPhoneValid, formData.address]);

  const isPasswordValid = useMemo(() => {
    return formData.password.length >= 8;
  }, [formData.password]);

  const isConfirmMatch = useMemo(() => {
    return formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;
  }, [formData.password, formData.confirmPassword]);

  const isStep2Valid = useMemo(() => {
    return isPasswordValid && isConfirmMatch && formData.agreement;
  }, [isPasswordValid, isConfirmMatch, formData.agreement]);

  const passwordStrength = useMemo(() => {
    if (!formData.password) return 0;
    let score = 0;
    if (formData.password.length >= 8) score++;
    if (/[A-Z]/.test(formData.password) && /[a-z]/.test(formData.password)) score++;
    if (/[0-9]/.test(formData.password)) score++;
    if (/[^A-Za-z0-9]/.test(formData.password)) score++;
    return score;
  }, [formData.password]);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedStep1(true);
    if (!isStep1Valid) return;
    setStep(2);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedStep2(true);
    if (!isStep1Valid || !isStep2Valid || isSubmitting) return;

    setIsSubmitting(true);
    setRegistrationError(null);
    const result = await registerWithApi({
      email: formData.email,
      password: formData.password,
      password_confirmation: formData.confirmPassword,
      name: formData.name,
      role: activeRole,
      address: formData.address,
      latitude: formData.latitude,
      longitude: formData.longitude,
      phone_number: formData.phone,
      description: formData.description,
    });

    setIsSubmitting(false);
    if (!result.success || !result.user) {
      setRegistrationError(result.error || 'Pendaftaran gagal. Silakan coba lagi.');
      return;
    }

    navigate('/login', { replace: true, state: { from: state?.from, email: result.user.email } });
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
                {activeRole === 'pengelola' ? 'Pendaftaran Akun Pengelola' : 'Pendaftaran Akun Penyedia'}
              </span>
            </div>
          </Link>

          {step === 1 ? (
            <Link
              to="/login"
              state={{ from: state?.from }}
              className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#475569] transition-colors hover:text-[#0f172a] sm:text-sm"
            >
              <ArrowLeft className="size-4 stroke-[2.2]" aria-hidden="true" />
              <span>Kembali ke login</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#475569] transition-colors hover:text-[#0f172a] sm:text-sm"
            >
              <ArrowLeft className="size-4 stroke-[2.2]" aria-hidden="true" />
              <span>Kembali ke langkah 1</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="portal-surface motion-enter w-full max-w-[640px] rounded-3xl p-8 sm:p-11">
          <div className="mx-auto mb-6 grid size-[68px] place-items-center rounded-2xl border border-[#dcfce7] bg-[#ecfdf3] text-[#15803d]">
            {step === 1 ? (
              <Building2 className="size-8 stroke-[2]" aria-hidden="true" />
            ) : (
              <LockOpen className="size-8 stroke-[2.2]" aria-hidden="true" />
            )}
          </div>

          <h1 className="font-heading mb-1.5 text-center text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-[28px]">
            {step === 1
              ? activeRole === 'pengelola'
                ? 'Daftar sebagai pengelola'
                : 'Daftar sebagai penyedia'
              : 'Buat kata sandi'}
          </h1>
          <p className="mb-6 text-center text-xs text-[#475569] sm:text-sm">
            {step === 1
              ? activeRole === 'pengelola'
                ? 'Langkah 1 dari 2 · Kontak dan alamat lembaga'
                : 'Langkah 1 dari 2 · Kontak dan alamat pengambilan'
              : 'Langkah 2 dari 2 · Buat kata sandi keamanan'}
          </p>

          <div className="mb-6">
            <div className="mb-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {step === 1 ? (
                  <div className="grid size-5 shrink-0 place-items-center rounded-full bg-[#15803d] text-[11px] font-bold text-white">
                    1
                  </div>
                ) : (
                  <div className="grid size-5 shrink-0 place-items-center rounded-full border border-[#dcfce7] bg-[#ecfdf3] text-[11px] font-bold text-[#15803d]">
                    <Check className="size-3 stroke-[3]" aria-hidden="true" />
                  </div>
                )}
                <span className="font-bold text-[#15803d]">
                  {step === 1 ? 'Kontak & Alamat' : 'Kontak & Alamat Selesai'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                    step === 2 ? 'bg-[#15803d] text-white' : 'bg-[#f5f4ed] text-[#475569]'
                  }`}
                >
                  2
                </div>
                <span className={step === 2 ? 'font-bold text-[#15803d]' : 'font-medium text-[#475569]'}>
                  Kata Sandi
                </span>
              </div>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-[#e6e4dd]">
              <div
                className={`h-full rounded-full bg-[#15803d] transition-all duration-300 ${
                  step === 1 ? 'w-1/2' : 'w-full'
                }`}
              />
            </div>
          </div>

          {step === 1 && (
            <form onSubmit={handleNextStep} noValidate>
              <div className="mb-6 flex items-center justify-between rounded-xl border border-[#dcfce7] bg-[#ecfdf3] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-[#15803d]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#0f172a] sm:text-sm">Jenis akun:</span>
                </div>
                <div className="rounded-lg border border-[#dcfce7] bg-white px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#15803d] uppercase">
                  {activeRole === 'pengelola' ? 'PENGELOLA' : 'PENYEDIA'}
                </div>
              </div>

              <div className="mb-5">
                <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  {activeRole === 'pengelola' ? 'Nama Lembaga / Penanggung Jawab' : 'Nama Usaha / Penanggung Jawab'}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={
                      activeRole === 'pengelola'
                        ? 'Contoh: Dapur Komunitas Harapan'
                        : 'Contoh: Dapur Roti Nusantara'
                    }
                    className={`portal-input h-13 pl-12 pr-4 ${
                      touchedStep1 && formData.name.trim().length < 2 ? 'border-rose-500' : ''
                    }`}
                  />
                </div>
                {touchedStep1 && formData.name.trim().length < 2 && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Nama lembaga/usaha wajib diisi.</p>
                )}
              </div>

              <div className="mb-5">
                <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  Email organisasi
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                    placeholder="contoh: operasional@organisasi.id"
                    className={`portal-input h-13 pl-12 pr-4 ${
                      touchedStep1 && !isEmailValid ? 'border-rose-500' : ''
                    }`}
                  />
                </div>
                {touchedStep1 && !isEmailValid && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Format email tidak valid.</p>
                )}
              </div>

              <div className="mb-5">
                <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  Nomor Telepon / WhatsApp
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Contoh: 081234567890"
                    className={`portal-input h-13 pl-12 pr-4 ${
                      touchedStep1 && !isPhoneValid ? 'border-rose-500' : ''
                    }`}
                  />
                </div>
                {touchedStep1 && !isPhoneValid && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Nomor telepon minimal 10 digit angka.</p>
                )}
              </div>

              <div className="mb-5">
                <label htmlFor="reg-address" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  {activeRole === 'pengelola'
                    ? 'Alamat Lengkap Posko Penyaluran'
                    : 'Alamat Lengkap Lokasi Pengambilan'}
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-3.5 left-4 size-5 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <textarea
                    id="reg-address"
                    rows={3}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Tuliskan nama jalan, kecamatan, dan kota..."
                    className={`portal-input min-h-[92px] resize-none py-3 pl-12 pr-4 ${
                      touchedStep1 && formData.address.trim().length < 5 ? 'border-rose-500' : ''
                    }`}
                  />
                </div>
                {touchedStep1 && formData.address.trim().length < 5 && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Alamat lengkap wajib diisi.</p>
                )}
              </div>

              <div className="mb-5">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0f172a] sm:text-sm">
                    Tandai Lokasi di Peta
                  </span>
                  <span className="text-xs text-[#64748b]">Opsional · Point &amp; Click</span>
                </div>
                <LocationMap
                  editable
                  latitude={formData.latitude}
                  longitude={formData.longitude}
                  address={formData.address}
                  markerTitle={formData.name || 'Lokasi Anda'}
                  heightClass="h-60"
                  onChange={({ latitude, longitude, resolvedAddress }) => {
                    setFormData((prev) => ({
                      ...prev,
                      latitude,
                      longitude,
                      address:
                        resolvedAddress && (!prev.address.trim() || prev.address.length < 15)
                          ? resolvedAddress
                          : prev.address,
                    }));
                  }}
                />
              </div>

              <div className="mb-6">
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="reg-desc" className="text-xs font-semibold text-[#0f172a] sm:text-sm">
                    {activeRole === 'pengelola'
                      ? 'Deskripsi Posko / Fasilitas'
                      : 'Deskripsi Usaha / Fasilitas Dapur'}
                  </label>
                  <span className="text-xs text-[#64748b]">Opsional</span>
                </div>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute top-3.5 left-4 size-5 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <textarea
                    id="reg-desc"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder={
                      activeRole === 'pengelola'
                        ? 'Contoh: Posko penyaluran pangan ke komunitas setempat.'
                        : 'Contoh: Dapur katering dan roti dengan penyimpanan dingin.'
                    }
                    className="portal-input min-h-[82px] resize-none py-3 pl-12 pr-4"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="rescue-action rescue-action-primary motion-action h-13 w-full text-sm sm:text-base"
              >
                <span>Lanjut</span>
                <ArrowRight className="size-4 stroke-[2.5]" aria-hidden="true" />
              </button>

              <div className="my-6 w-full border-t border-[#e6e4dd]" />
              <div className="text-center text-xs text-[#475569] sm:text-sm">
                Sudah memiliki akun?{' '}
                <Link to="/login" state={{ from: state?.from }} className="font-bold text-[#15803d] hover:underline">
                  Masuk
                </Link>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleFinalSubmit} noValidate>
              {registrationError && (
                <p
                  role="alert"
                  className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 sm:text-sm"
                >
                  {registrationError}
                </p>
              )}

              <div className="mb-5">
                <label htmlFor="reg-pw" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  Kata Sandi
                </label>
                <div className="relative">
                  <LockOpen
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-pw"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimal 8 karakter"
                    className={`portal-input h-13 pl-12 pr-12 ${
                      touchedStep2 && !isPasswordValid ? 'border-rose-500' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed]"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showPassword ? (
                      <EyeOff className="size-5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {formData.password.length > 0 && (
                  <div className="mt-2 flex items-center gap-1.5 px-1">
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength >= 1 ? 'bg-amber-400' : 'bg-[#e6e4dd]'
                      }`}
                    />
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength >= 2 ? 'bg-amber-500' : 'bg-[#e6e4dd]'
                      }`}
                    />
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength >= 3 ? 'bg-[#15803d]' : 'bg-[#e6e4dd]'
                      }`}
                    />
                    <div
                      className={`h-1 flex-1 rounded-full ${
                        passwordStrength >= 4 ? 'bg-[#15803d]' : 'bg-[#e6e4dd]'
                      }`}
                    />
                  </div>
                )}

                {touchedStep2 && !isPasswordValid && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Kata sandi minimal 8 karakter.</p>
                )}
              </div>

              <div className="mb-5">
                <label htmlFor="reg-pw-confirm" className="mb-1.5 block text-xs font-semibold text-[#0f172a] sm:text-sm">
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <Shield
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-pw-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="Ulangi kata sandi"
                    className={`portal-input h-13 pl-12 pr-12 ${
                      touchedStep2 && !isConfirmMatch ? 'border-rose-500' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute top-1/2 right-2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed]"
                    aria-label={showConfirmPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {touchedStep2 && !isConfirmMatch && (
                  <p className="mt-1 pl-1 text-xs text-rose-600">Konfirmasi kata sandi tidak cocok.</p>
                )}
              </div>

              <div className="my-6 flex items-start gap-3">
                <input
                  id="agreement"
                  type="checkbox"
                  checked={formData.agreement}
                  onChange={(e) => setFormData({ ...formData, agreement: e.target.checked })}
                  className="mt-0.5 size-4 shrink-0 rounded border-[#d6d3cb] accent-[#15803d]"
                />
                <label htmlFor="agreement" className="select-none text-xs leading-relaxed text-[#475569]">
                  Saya menyetujui standar keamanan pangan dan prosedur pengambilan FoodRescue.
                </label>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rescue-action rescue-action-secondary h-13 w-1/3 text-sm sm:text-base"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={!isStep2Valid || isSubmitting}
                  className="rescue-action rescue-action-primary motion-action h-13 w-2/3 text-sm sm:text-base disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Membuat akun...' : 'Buat akun'}</span>
                  <Check className="size-4 stroke-[2.5]" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export { RegisterFlow as RegisterProvider };
export default RegisterFlow;
