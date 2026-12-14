import React, { useEffect, useState } from 'react';
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { usePengelola, PengelolaAccount } from '../PengelolaContext';
import { changePassword, saveProfile } from '../../../services/auth';
import { LocationMap } from '../../../components/map/LocationMap';

export function PengelolaPengaturan() {
  const { accountData, updateAccount, showToast } = usePengelola();

  const [formData, setFormData] = useState<PengelolaAccount>({ ...accountData });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    setFormData({ ...accountData });
  }, [accountData]);

  const handleChange = (field: keyof PengelolaAccount, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = formData.institutionName.trim();
    const phone = formData.phone.trim();
    const address = formData.address.trim();
    const description = formData.description.trim();

    if (!name || !phone || !address) {
      showToast('Nama lembaga, nomor telepon, dan alamat wajib diisi.');
      return;
    }

    const error = await saveProfile({
      name,
      email: formData.officialEmail,
      phone_number: phone,
      address,
      latitude: formData.latitude,
      longitude: formData.longitude,
      description: description || null,
    });
    if (error) {
      showToast(error);
      return;
    }
    updateAccount({
      institutionName: name,
      officialEmail: formData.officialEmail,
      phone,
      address,
      latitude: formData.latitude,
      longitude: formData.longitude,
      description,
    });
    showToast('Perubahan tersimpan');
  };

  const handleResetProfile = () => {
    setFormData({ ...accountData });
    showToast('Form dikembalikan ke data awal');
  };

  const handleUpdatePassword = async () => {
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError('Kata sandi saat ini wajib diisi.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setPasswordError('Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const error = await changePassword(currentPassword, newPassword, confirmPassword);
    if (error) {
      setPasswordError(error);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    showToast('Kata sandi berhasil diperbarui');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Pengaturan Akun
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola profil organisasi penerima, kontak posko, dan kata sandi akses portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 rounded-lg border border-[#e6e4dd] bg-white px-3 py-2 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
              ID Lembaga
            </span>
            <span className="font-mono font-bold text-[#0f172a]">
              {accountData.institutionId}
            </span>
          </div>
          <span className="rounded-md bg-[#ecfdf3] px-3 py-1.5 text-xs font-semibold text-[#166534]">
            Mitra Terverifikasi
          </span>
        </div>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 lg:col-span-8">
          <form onSubmit={handleSaveProfile} className="portal-surface space-y-5 p-6">
            <div className="border-b border-[#e6e4dd] pb-4">
              <h2 className="font-heading text-base font-bold text-[#0f172a]">
                Identitas Organisasi & Kontak
              </h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                Informasi ini digunakan oleh mitra penyedia saat koordinasi pengambilan batch surplus.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pgl-institution"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Nama Lembaga / Posko
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="pgl-institution"
                    type="text"
                    value={formData.institutionName}
                    onChange={(e) => handleChange('institutionName', e.target.value)}
                    className="portal-input pl-10 pr-4 text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pgl-pic"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Penanggung Jawab
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="pgl-pic"
                    type="text"
                    value={formData.picName}
                    readOnly
                    className="portal-input cursor-not-allowed bg-[#fcfbf8] pl-10 pr-4 text-xs opacity-75"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pgl-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Email Resmi
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="pgl-email"
                    type="email"
                    value={formData.officialEmail}
                    readOnly
                    className="portal-input cursor-not-allowed bg-[#fcfbf8] pl-10 pr-4 text-xs opacity-75"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pgl-phone"
                  className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                >
                  Nomor Telepon / WhatsApp
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
                    aria-hidden="true"
                  />
                  <input
                    id="pgl-phone"
                    type="text"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="Contoh: 0812-3456-7890"
                    className="portal-input pl-10 pr-4 text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="pgl-address"
                className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
              >
                Alamat Lengkap Posko
              </label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-[#64748b]"
                  aria-hidden="true"
                />
                <input
                  id="pgl-address"
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="Tuliskan jalan, kecamatan, dan kota posko..."
                  className="portal-input pl-10 pr-4 text-xs"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0f172a]">
                Pin Lokasi Posko di Peta
              </span>
              <LocationMap
                editable
                latitude={formData.latitude}
                longitude={formData.longitude}
                address={formData.address}
                markerTitle={formData.institutionName}
                heightClass="h-56"
                onChange={({ latitude, longitude, resolvedAddress }) => {
                  setFormData((prev) => ({
                    ...prev,
                    latitude,
                    longitude,
                    address: resolvedAddress && !prev.address.trim() ? resolvedAddress : prev.address,
                  }));
                }}
              />
            </div>

            <div>
              <label
                htmlFor="pgl-description"
                className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
              >
                Deskripsi & Jangkauan Penyaluran
              </label>
              <textarea
                id="pgl-description"
                rows={3}
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Ceritakan profil lembaga, kelompok penerima manfaat, dan jadwal operasional..."
                className="portal-input min-h-[92px] resize-none text-xs"
              />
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
        </div>

        <aside className="col-span-12 space-y-5 lg:col-span-4">
          <section className="portal-surface space-y-4 p-5">
            <div className="flex items-center gap-2 border-b border-[#e6e4dd] pb-3">
              <Lock className="size-4 text-[#15803d]" aria-hidden="true" />
              <h2 className="font-heading text-sm font-bold text-[#0f172a]">
                Ubah Kata Sandi
              </h2>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="pgl-curr-pw"
                  className="mb-1 block text-xs font-semibold text-[#0f172a]"
                >
                  Kata Sandi Saat Ini
                </label>
                <div className="relative">
                  <input
                    id="pgl-curr-pw"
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

              <div>
                <label
                  htmlFor="pgl-new-pw"
                  className="mb-1 block text-xs font-semibold text-[#0f172a]"
                >
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    id="pgl-new-pw"
                    type={showNewPass ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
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
                  htmlFor="pgl-confirm-pw"
                  className="mb-1 block text-xs font-semibold text-[#0f172a]"
                >
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="pgl-confirm-pw"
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

              {passwordError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {passwordError}
                </p>
              )}

              <button
                type="button"
                onClick={handleUpdatePassword}
                className="rescue-action rescue-action-secondary motion-action w-full text-xs"
              >
                <RefreshCw className="size-3.5 text-[#15803d]" aria-hidden="true" />
                <span>Perbarui Kata Sandi</span>
              </button>
            </div>
          </section>

          <section className="portal-surface space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-[#15803d]" aria-hidden="true" />
                <h2 className="font-heading text-sm font-bold text-[#0f172a]">Status Keanggotaan</h2>
              </div>
              <span className="rounded-md bg-[#ecfdf3] px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                Aktif
              </span>
            </div>
            <div className="space-y-2 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Peran Portal</span>
                <span className="font-semibold text-[#0f172a]">Pengelola Pangan</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Wilayah Operasional</span>
                <span className="truncate font-semibold text-[#0f172a]">
                  {accountData.address || 'Belum diatur'}
                </span>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-[#475569]">
              Pastikan nomor telepon dan alamat posko selalu akurat untuk memudahkan penjemputan batch surplus.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default PengelolaPengaturan;
