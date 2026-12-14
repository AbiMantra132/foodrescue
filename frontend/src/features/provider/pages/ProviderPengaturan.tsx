import React, { useEffect, useState } from 'react';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  Store,
} from 'lucide-react';
import { useProvider, type AccountData } from '../ProviderContext';
import { changePassword, saveProfile } from '../../../services/auth';
import { ModalShell } from '../../../components/ui/ModalShell';
import { LocationMap } from '../../../components/map/LocationMap';

export default function ProviderPengaturan() {
  const { accountData, updateAccount } = useProvider();

  const [formData, setFormData] = useState<AccountData>({ ...accountData });
  const [saved, setSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, newPw: false, confirm: false });
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    setFormData({ ...accountData });
  }, [accountData]);

  function handleChange(field: keyof AccountData) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setFormData((f) => ({ ...f, [field]: e.target.value }));
    };
  }

  async function handleSave() {
    setProfileError('');
    const name = formData.name.trim();
    const phone = formData.phone.trim();
    const address = formData.address.trim();
    const description = formData.description.trim();

    if (!name || !phone || !address) {
      setProfileError('Nama organisasi, nomor telepon, dan alamat wajib diisi.');
      return;
    }

    const error = await saveProfile({
      name,
      email: formData.email,
      phone_number: phone,
      address,
      latitude: formData.latitude,
      longitude: formData.longitude,
      description: description || null,
    });
    if (error) {
      setProfileError(error);
      return;
    }
    updateAccount({ ...formData, name, phone, address, description });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleCancel() {
    setFormData({ ...accountData });
  }

  async function handlePasswordSave() {
    if (!pwForm.current || !pwForm.newPw || !pwForm.confirm) {
      setPwError('Semua field wajib diisi.');
      return;
    }
    if (pwForm.newPw.length < 8) {
      setPwError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (pwForm.newPw !== pwForm.confirm) {
      setPwError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    const error = await changePassword(pwForm.current, pwForm.newPw, pwForm.confirm);
    if (error) {
      setPwError(error);
      return;
    }
    setPwError('');
    setShowPasswordModal(false);
    setPwForm({ current: '', newPw: '', confirm: '' });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {profileError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {profileError}
        </p>
      )}

      {saved && (
        <div
          role="status"
          className="motion-enter fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#166534] bg-[#15803d] px-5 py-3 text-sm font-semibold text-white shadow-lg"
        >
          <CheckCircle className="size-4" aria-hidden="true" />
          <span>Perubahan berhasil disimpan</span>
        </div>
      )}

      <ModalShell
        open={showPasswordModal}
        onClose={() => {
          setShowPasswordModal(false);
          setPwError('');
          setPwForm({ current: '', newPw: '', confirm: '' });
        }}
        titleId="provider-pw-title"
      >
        <h2 id="provider-pw-title" className="font-heading mb-5 text-lg font-bold text-[#0f172a]">
          Ubah Kata Sandi
        </h2>

        {pwError && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            {pwError}
          </div>
        )}

        {(['current', 'newPw', 'confirm'] as const).map((field) => {
          const labels = {
            current: 'Kata Sandi Saat Ini',
            newPw: 'Kata Sandi Baru',
            confirm: 'Konfirmasi Kata Sandi Baru',
          };
          return (
            <div key={field} className="mb-4">
              <label htmlFor={`pw-${field}`} className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                {labels[field]}
              </label>
              <div className="relative">
                <input
                  id={`pw-${field}`}
                  type={showPw[field] ? 'text' : 'password'}
                  value={pwForm[field]}
                  onChange={(e) => setPwForm((f) => ({ ...f, [field]: e.target.value }))}
                  className="portal-input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => ({ ...s, [field]: !s[field] }))}
                  className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed] hover:text-[#0f172a]"
                  aria-label={showPw[field] ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPw[field] ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          );
        })}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => {
              setShowPasswordModal(false);
              setPwError('');
              setPwForm({ current: '', newPw: '', confirm: '' });
            }}
            className="rescue-action rescue-action-secondary flex-1"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handlePasswordSave}
            className="rescue-action rescue-action-primary motion-action flex-1"
          >
            Simpan Kata Sandi
          </button>
        </div>
      </ModalShell>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6e4dd] pb-5">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Pengaturan Akun
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola profil organisasi penyedia dan kata sandi akses portal.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={handleCancel} className="rescue-action rescue-action-secondary">
            Batal
          </button>
          <button type="button" onClick={handleSave} className="rescue-action rescue-action-primary motion-action">
            <CheckCircle className="size-4" aria-hidden="true" />
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="portal-surface p-6">
            <div className="mb-5 border-b border-[#e6e4dd] pb-4">
              <h2 className="font-heading text-base font-bold text-[#0f172a]">Profil akun</h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                Informasi identitas mitra penyedia dan lokasi pengambilan donasi.
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="provider-name" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                    Nama Lengkap / Organisasi
                  </label>
                  <div className="relative">
                    <Building2
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                      aria-hidden="true"
                    />
                    <input
                      id="provider-name"
                      type="text"
                      value={formData.name}
                      onChange={handleChange('name')}
                      className="portal-input pl-10 pr-4"
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-sm font-semibold text-[#0f172a]">Peran Akun</span>
                  <div className="flex min-h-11 items-center gap-3 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] px-3.5">
                    <Store className="size-4 shrink-0 text-[#64748b]" aria-hidden="true" />
                    <span className="text-sm font-medium text-[#0f172a]">Penyedia</span>
                    <span className="ml-auto rounded-md bg-[#ecfdf3] px-2 py-0.5 text-xs font-bold text-[#166534]">
                      Aktif
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="provider-email" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                      aria-hidden="true"
                    />
                    <input
                      id="provider-email"
                      type="email"
                      value={formData.email}
                      readOnly
                      className="portal-input cursor-not-allowed bg-[#fcfbf8] pl-10 pr-4 opacity-75"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="provider-phone" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                    Nomor Telepon
                  </label>
                  <div className="relative">
                    <Phone
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                      aria-hidden="true"
                    />
                    <input
                      id="provider-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange('phone')}
                      className="portal-input pl-10 pr-4"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="provider-address" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                  Alamat Lengkap
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <textarea
                    id="provider-address"
                    value={formData.address}
                    onChange={handleChange('address')}
                    rows={2}
                    className="portal-input h-auto resize-none py-3 pl-10 pr-4"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                  Pin Lokasi di Peta
                </span>
                <LocationMap
                  editable
                  latitude={formData.latitude}
                  longitude={formData.longitude}
                  address={formData.address}
                  markerTitle={formData.name}
                  heightClass="h-64"
                  onChange={({ latitude, longitude, resolvedAddress }) => {
                    setFormData((f) => ({
                      ...f,
                      latitude,
                      longitude,
                      address: resolvedAddress && !f.address.trim() ? resolvedAddress : f.address,
                    }));
                  }}
                />
              </div>

              <div>
                <label htmlFor="provider-desc" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                  Deskripsi Profil
                </label>
                <textarea
                  id="provider-desc"
                  value={formData.description}
                  onChange={handleChange('description')}
                  rows={3}
                  className="portal-input h-auto resize-none py-3"
                />
              </div>
            </div>
          </section>

          <section className="portal-surface p-6">
            <h2 className="font-heading text-base font-bold text-[#0f172a]">Kata Sandi</h2>
            <p className="mt-0.5 mb-4 text-xs text-[#475569]">
              Perbarui kata sandi untuk menjaga keamanan akses portal penyedia.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] px-4 py-3">
              <div className="flex items-center gap-3">
                <Lock className="size-5 text-[#64748b]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#0f172a]">Kata Sandi Akun</p>
                  <p className="text-xs text-[#475569]">Terakhir diperbarui saat registrasi atau ganti sandi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="rescue-action rescue-action-secondary"
              >
                Ubah Kata Sandi
              </button>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="portal-surface p-5 text-center">
            <div className="mx-auto mb-3 grid size-14 place-items-center rounded-xl bg-[#ecfdf3] text-[#15803d]">
              <Building2 className="size-7" aria-hidden="true" />
            </div>
            <p className="font-heading text-sm font-bold text-[#0f172a]">{formData.name}</p>
            <p className="mt-1 text-xs font-medium text-[#166534]">Penyedia Surplus Pangan</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
