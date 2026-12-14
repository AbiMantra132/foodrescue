import React, { useEffect, useState, useRef } from 'react';
import {
  Shield,
  CheckCircle2,
  Lock,
  Camera,
  Info,
  Check,
  Download,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import { useAdmin, AdminProfile } from '../AdminContext';
import { changePassword, saveProfile } from '../../../services/auth';

export function AdminPengaturan() {
  const { profile, updateProfile, showToast } = useAdmin();

  const [formData, setFormData] = useState<AdminProfile>({ ...profile });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  useEffect(() => {
    setFormData({ ...profile });
  }, [profile]);

  const handleProfileChange = (field: keyof AdminProfile, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();

    if (!name || !email) {
      showToast('Nama lengkap dan email wajib diisi.');
      return;
    }

    const payload: { name: string; email: string; phone_number?: string } = { name, email };
    if (phone) {
      payload.phone_number = phone;
    }

    const error = await saveProfile(payload);
    if (error) {
      showToast(error);
      return;
    }
    updateProfile({ name, email, phone });
    showToast('Perubahan tersimpan');
  };

  const handleResetProfile = () => {
    setFormData({ ...profile });
    showToast('Data dikembalikan ke nilai awal');
  };

  const handleUpdatePassword = async () => {
    setPassError(null);
    if (!currentPassword) {
      setPassError('Kata sandi saat ini wajib diisi.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPassError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[^A-Za-z0-9]/.test(newPassword);

    if (!hasUpperCase || !hasNumber || !hasSpecial) {
      setPassError('Kata sandi wajib mengandung kombinasi huruf besar, angka, dan simbol.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const error = await changePassword(currentPassword, newPassword, confirmPassword);
    if (error) {
      setPassError(error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Kata sandi berhasil diperbarui');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData((prev) => ({ ...prev, avatarUrl: url }));
      updateProfile({ avatarUrl: url });
      showToast('Pratinjau foto profil hanya berlaku di sesi ini.');
    }
  };

  const handleDownloadSOP = () => {
    const textContent =
      'PANDUAN OPERASIONAL STANDAR KURASI FOODRESCUE\n\n' +
      '1. Kemasan primer rapat, bersih, dan tersegel utuh.\n' +
      '2. Foto batch memperlihatkan kondisi pangan dan keterangan waktu.\n' +
      '3. Batas waktu pengambilan masih mencukupi untuk penjemputan posko (> 2 jam).\n';
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SOP_Kurasi_Pangan_FoodRescue.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Panduan SOP berhasil diunduh');
  };

  const initials = formData.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Pengaturan Admin
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola profil verifikator, keamanan akun, dan ringkasan kriteria kurasi.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 self-start rounded-md bg-[#ecfdf3] px-3 py-1.5 text-xs font-semibold text-[#166534] sm:self-auto">
          <span className="size-2 rounded-full bg-[#15803d]" aria-hidden="true" />
          <span>{profile.nodeStatus}</span>
        </span>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-6 lg:col-span-8">
          <form onSubmit={handleSaveProfile} className="portal-surface space-y-5 p-6">
            <div className="border-b border-[#e6e4dd] pb-4">
              <h2 className="font-heading text-base font-bold text-[#0f172a]">
                Profil Verifikator
              </h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                Identitas petugas yang tercatat dalam log persetujuan dan penolakan batch.
              </p>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                {formData.avatarUrl ? (
                  <img
                    src={formData.avatarUrl}
                    alt={formData.name}
                    className="size-14 rounded-full border border-[#e6e4dd] object-cover"
                  />
                ) : (
                  <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#15803d] text-base font-bold text-white">
                    {initials || 'AD'}
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-bold text-[#0f172a]">{formData.name}</h3>
                  <p className="text-xs text-[#475569]">{formData.authority}</p>
                </div>
              </div>

              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rescue-action rescue-action-secondary text-xs"
                >
                  <Camera className="size-3.5 text-[#475569]" aria-hidden="true" />
                  <span>Preview foto</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="adm-name"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="adm-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleProfileChange('name', e.target.value)}
                  className="portal-input text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="adm-nip"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  ID Petugas
                </label>
                <div className="relative">
                  <input
                    id="adm-nip"
                    type="text"
                    value={formData.nip}
                    readOnly
                    className="portal-input cursor-not-allowed bg-[#fcfbf8] pr-10 text-xs opacity-75"
                  />
                  <Lock
                    className="pointer-events-none absolute top-1/2 right-3.5 size-3.5 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="adm-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Alamat Email
                </label>
                <input
                  id="adm-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleProfileChange('email', e.target.value)}
                  className="portal-input text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="adm-phone"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Nomor Telepon
                </label>
                <input
                  id="adm-phone"
                  type="text"
                  value={formData.phone}
                  onChange={(e) => handleProfileChange('phone', e.target.value)}
                  className="portal-input text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#e6e4dd] pt-4">
              <button
                type="button"
                onClick={handleResetProfile}
                className="rescue-action rescue-action-secondary text-xs"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rescue-action rescue-action-primary motion-action text-xs"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>

          <section className="portal-surface space-y-4 p-6">
            <div className="flex items-center gap-2.5 border-b border-[#e6e4dd] pb-4">
              <div className="grid size-8 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
                <Shield className="size-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-[#0f172a]">
                  Keamanan Akun
                </h2>
                <p className="text-xs text-[#475569]">
                  Perbarui kata sandi akun verifikator secara berkala.
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="adm-curr-pw"
                  className="mb-1 block text-xs font-semibold text-[#0f172a]"
                >
                  Kata Sandi Saat Ini
                </label>
                <div className="relative">
                  <input
                    id="adm-curr-pw"
                    type={showCurrentPass ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="portal-input pr-11 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed]"
                    aria-label={showCurrentPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    {showCurrentPass ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="adm-new-pw"
                    className="mb-1 block text-xs font-semibold text-[#0f172a]"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="adm-new-pw"
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 8 karakter unik"
                      className="portal-input pr-11 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed]"
                      aria-label={showNewPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      {showNewPass ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="adm-confirm-pw"
                    className="mb-1 block text-xs font-semibold text-[#0f172a]"
                  >
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="adm-confirm-pw"
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="portal-input pr-11 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute top-1/2 right-1.5 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748b] hover:bg-[#f5f4ed]"
                      aria-label={showConfirmPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    >
                      {showConfirmPass ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#e6e4dd] bg-[#f5f4ed] p-3 text-xs text-[#475569]">
                <Info className="mt-0.5 size-4 shrink-0 text-[#b45309]" aria-hidden="true" />
                <span>
                  Kata sandi wajib mengandung kombinasi huruf besar, angka, dan simbol untuk keamanan akun verifikator.
                </span>
              </div>

              {passError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                  {passError}
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleUpdatePassword}
                  className="rescue-action rescue-action-primary motion-action text-xs"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  <span>Perbarui Kata Sandi</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        <aside className="col-span-12 space-y-4 lg:col-span-4">
          <section className="portal-surface space-y-4 p-5">
            <div className="border-b border-[#e6e4dd] pb-3">
              <h2 className="font-heading text-sm font-bold text-[#0f172a]">
                Kriteria verifikasi
              </h2>
              <p className="mt-0.5 text-[11px] text-[#64748b]">
                Tiga poin pemeriksaan wajib sebelum batch diterbitkan
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  title: 'Kemasan Primer Rapat & Tersegel Utuh',
                  desc: 'Wadah bebas dari kebocoran atau paparan kontaminasi luar.',
                },
                {
                  title: 'Foto Jelas & Informatif',
                  desc: 'Mitra menyertakan foto produk yang tampak utuh dan sesuai deskripsi.',
                },
                {
                  title: 'Masa Layak Konsumsi Memadai',
                  desc: 'Waktu pengambilan tersisa cukup untuk proses penjemputan pengelola.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-2.5 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-[#15803d] text-white">
                    <Check className="size-3.5 stroke-[3]" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-[#0f172a]">{item.title}</h3>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadSOP}
              className="rescue-action rescue-action-secondary motion-action w-full text-xs"
            >
              <Download className="size-3.5 text-[#15803d]" aria-hidden="true" />
              <span>Unduh Ringkasan SOP (.txt)</span>
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default AdminPengaturan;
