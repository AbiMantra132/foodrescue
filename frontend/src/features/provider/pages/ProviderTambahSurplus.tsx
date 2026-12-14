import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Utensils,
  ShieldCheck,
  CheckCircle,
  MessageCircle,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useProvider } from '../ProviderContext';
import { ModalShell } from '../../../components/ui/ModalShell';

type Category = 'matang' | 'mentah';

interface FormState {
  nama: string;
  asal: string;
  berat: string;
  kondisi: string;
  pickupDeadline: string;
}

function defaultDeadlineValue(): string {
  const dt = new Date(Date.now() + 4 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export default function ProviderTambahSurplus() {
  const navigate = useNavigate();
  const { addSurplus, setIsChatOpen } = useProvider();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>({
    nama: '',
    asal: '',
    berat: '',
    kondisi: '',
    pickupDeadline: defaultDeadlineValue(),
  });
  const [category, setCategory] = useState<Category>('matang');
  const [charCount, setCharCount] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [errors, setErrors] = useState<Partial<FormState & { photo: string; submit: string }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  function handleNamaChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.slice(0, 150);
    setForm((f) => ({ ...f, nama: val }));
    setCharCount(val.length);
    if (val) setErrors((err) => ({ ...err, nama: undefined }));
  }

  function handleChange(field: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      if (e.target.value) setErrors((err) => ({ ...err, [field]: undefined }));
    };
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setErrors((err) => ({ ...err, photo: 'Gunakan foto JPG, PNG, atau WebP.' }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((err) => ({ ...err, photo: 'Ukuran file maksimal 2 MB.' }));
      return;
    }
    setErrors((err) => ({ ...err, photo: undefined }));
    setSelectedFile(file);
    setPhotoName(file.name);
    setPhotoUrl(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    setSelectedFile(null);
    setPhotoUrl('');
    setPhotoName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function validate(): boolean {
    const newErrors: typeof errors = {};
    if (!form.nama.trim()) newErrors.nama = 'Nama makanan wajib diisi.';
    if (!form.asal.trim()) newErrors.asal = 'Asal surplus wajib diisi.';
    if (!form.berat || Number(form.berat) <= 0)
      newErrors.berat = 'Berat makanan harus lebih dari 0 kg.';
    if (!form.kondisi.trim()) newErrors.kondisi = 'Kondisi penyimpanan wajib diisi.';
    if (!form.pickupDeadline || new Date(form.pickupDeadline).getTime() <= Date.now()) {
      newErrors.pickupDeadline = 'Pilih batas pengambilan setelah waktu sekarang.';
    }
    if (!selectedFile) newErrors.photo = 'Foto makanan wajib diunggah.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handlePublish() {
    if (!validate() || !selectedFile || isSubmitting) return;

    setIsSubmitting(true);
    setErrors((err) => ({ ...err, submit: undefined }));

    const formattedDeadline = new Date(form.pickupDeadline).toISOString();

    const result = await addSurplus({
      nama: form.nama.trim(),
      description: form.kondisi.trim(),
      kategori: category === 'matang' ? 'makanan_matang' : 'bahan_mentah',
      source_waste: form.asal.trim(),
      berat: parseFloat(form.berat),
      pickup_deadline: formattedDeadline,
      foto_makanan: selectedFile,
    });

    setIsSubmitting(false);

    if (!result.success) {
      setErrors((err) => ({ ...err, submit: result.message || 'Donasi gagal dikirim.' }));
      return;
    }

    setToast(true);
    setTimeout(() => {
      setToast(false);
      navigate('/provider/surplus');
    }, 1000);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-28 sm:p-6">
      {toast && (
        <div
          role="status"
          className="motion-enter fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#166534] bg-[#15803d] px-5 py-3 text-sm font-semibold text-white shadow-lg"
        >
          <CheckCircle className="size-4" aria-hidden="true" />
          <span>Donasi dikirim untuk verifikasi.</span>
        </div>
      )}

      <ModalShell
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        titleId="confirm-cancel-form"
        maxWidthClass="max-w-sm"
      >
        <h3 id="confirm-cancel-form" className="font-heading text-base font-bold text-[#0f172a]">
          Batalkan Pengisian Form?
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
          Data yang sudah diisi pada halaman ini tidak akan disimpan.
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(false)}
            className="rescue-action rescue-action-secondary flex-1"
          >
            Lanjutkan Isi
          </button>
          <button
            type="button"
            onClick={() => navigate('/provider/surplus')}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Ya, Batalkan
          </button>
        </div>
      </ModalShell>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6e4dd] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#475569]">Surplus Saya / Tambah Baru</p>
          <h1 className="font-heading mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Tambah Surplus Makanan
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(true)}
            className="rescue-action rescue-action-secondary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={isSubmitting}
            className="rescue-action rescue-action-primary motion-action disabled:opacity-50"
          >
            {isSubmitting ? 'Menyimpan...' : 'Publikasikan'}
          </button>
        </div>
      </div>

      {errors.submit && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {errors.submit}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="portal-surface p-6">
            <div className="mb-2 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
                <Utensils className="size-4.5" aria-hidden="true" />
              </span>
              <h2 className="font-heading text-base font-bold text-[#0f172a]">Informasi Pangan</h2>
            </div>
            <p className="mb-5 text-xs leading-relaxed text-[#475569]">
              Lengkapi detail surplus makanan untuk verifikasi dan pengambilan oleh lembaga pengelola.
            </p>

            <div className="space-y-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="nama-makanan" className="text-sm font-semibold text-[#0f172a]">
                    Nama Makanan *
                  </label>
                  <span className="text-xs text-[#64748b] tabular-nums">{charCount} / 150</span>
                </div>
                <input
                  id="nama-makanan"
                  type="text"
                  value={form.nama}
                  onChange={handleNamaChange}
                  maxLength={150}
                  placeholder="Contoh: Nasi Kotak Ayam Panggang, Roti Pastry Sarapan"
                  className={`portal-input ${errors.nama ? 'border-rose-500' : ''}`}
                />
                {errors.nama && <p className="mt-1 text-xs text-rose-600">{errors.nama}</p>}
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-[#0f172a]">
                  Kategori Surplus *
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      key: 'matang' as const,
                      title: 'Makanan Matang',
                      desc: 'Siap konsumsi dalam wadah tertutup',
                    },
                    {
                      key: 'mentah' as const,
                      title: 'Bahan Mentah',
                      desc: 'Sayur, buah, atau bahan segar layak olah',
                    },
                  ].map((option) => {
                    const selected = category === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setCategory(option.key)}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-[#15803d] bg-[#ecfdf3]'
                            : 'border-[#e6e4dd] bg-white hover:bg-[#fcfbf8]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 ${
                            selected ? 'border-[#15803d] bg-[#15803d]' : 'border-[#cbd5e1] bg-white'
                          }`}
                        >
                          {selected && <span className="size-1.5 rounded-full bg-white" />}
                        </span>
                        <div>
                          <div className="text-sm font-bold text-[#0f172a]">{option.title}</div>
                          <div className="mt-0.5 text-xs text-[#475569]">{option.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="asal-surplus" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                    Asal Surplus Makanan *
                  </label>
                  <input
                    id="asal-surplus"
                    type="text"
                    value={form.asal}
                    onChange={handleChange('asal')}
                    placeholder="Contoh: Buffet sarapan, acara rapat"
                    className={`portal-input ${errors.asal ? 'border-rose-500' : ''}`}
                  />
                  {errors.asal && <p className="mt-1 text-xs text-rose-600">{errors.asal}</p>}
                </div>

                <div>
                  <label htmlFor="berat-makanan" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                    Berat Makanan (Kg) *
                  </label>
                  <input
                    id="berat-makanan"
                    type="number"
                    value={form.berat}
                    onChange={handleChange('berat')}
                    placeholder="Contoh: 12.5"
                    className={`portal-input ${errors.berat ? 'border-rose-500' : ''}`}
                    min="0"
                    step="0.01"
                  />
                  {errors.berat && <p className="mt-1 text-xs text-rose-600">{errors.berat}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="pickup-deadline" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                  Batas Waktu Pengambilan *
                </label>
                <input
                  id="pickup-deadline"
                  type="datetime-local"
                  value={form.pickupDeadline}
                  onChange={handleChange('pickupDeadline')}
                  className={`portal-input ${errors.pickupDeadline ? 'border-rose-500' : ''}`}
                />
                {errors.pickupDeadline && (
                  <p className="mt-1 text-xs text-rose-600">{errors.pickupDeadline}</p>
                )}
              </div>
            </div>
          </section>

          <section className="portal-surface p-6">
            <div className="mb-2 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
                <ShieldCheck className="size-4.5" aria-hidden="true" />
              </span>
              <h2 className="font-heading text-base font-bold text-[#0f172a]">
                Kondisi Penyimpanan & Foto
              </h2>
            </div>
            <p className="mb-5 text-xs leading-relaxed text-[#475569]">
              Unggah foto kemasan asli untuk membantu admin meninjau kelayakan pangan.
            </p>

            <div className="space-y-5">
              <div>
                <label htmlFor="kondisi-simpan" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
                  Kondisi & Informasi Penyimpanan *
                </label>
                <textarea
                  id="kondisi-simpan"
                  value={form.kondisi}
                  onChange={handleChange('kondisi')}
                  rows={4}
                  placeholder="Jelaskan kondisi makanan, suhu simpan, jenis wadah, dan catatan alergen..."
                  className={`portal-input h-auto resize-none py-3 ${
                    errors.kondisi ? 'border-rose-500' : ''
                  }`}
                />
                {errors.kondisi && <p className="mt-1 text-xs text-rose-600">{errors.kondisi}</p>}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#0f172a]">Foto Makanan *</span>
                  <span className="text-xs text-[#64748b]">JPG, PNG, WebP · Maks 2 MB</span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {photoUrl ? (
                  <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <img
                        src={photoUrl}
                        alt="Pratinjau foto makanan"
                        className="aspect-[4/3] w-full rounded-lg object-cover sm:w-44"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <ImageIcon className="size-4 shrink-0 text-[#64748b]" aria-hidden="true" />
                          <span className="truncate text-xs font-medium text-[#0f172a]">{photoName}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#15803d] px-3 text-xs font-semibold text-[#15803d] hover:bg-[#ecfdf3]"
                          >
                            <RefreshCw className="size-3.5" aria-hidden="true" />
                            <span>Ganti Foto</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed p-10 transition-colors ${
                      errors.photo
                        ? 'border-rose-400 bg-rose-50'
                        : 'border-[#d6d3cb] bg-[#fcfbf8] hover:border-[#15803d] hover:bg-[#ecfdf3]/50'
                    }`}
                  >
                    <Upload className="size-6 text-[#15803d]" aria-hidden="true" />
                    <div className="text-center">
                      <p className="text-sm font-semibold text-[#0f172a]">Klik untuk unggah foto makanan</p>
                      <p className="mt-1 text-xs text-[#475569]">JPG, PNG, WebP · Maks 2 MB</p>
                    </div>
                  </button>
                )}

                {errors.photo && <p className="mt-1.5 text-xs text-rose-600">{errors.photo}</p>}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="portal-surface p-5">
            <h3 className="font-heading text-sm font-bold text-[#0f172a]">Ketentuan Publikasi</h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569]">
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                <span>Wadah makanan tertutup rapat dan higienis.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                <span>Batas waktu pengambilan diset lebih lambat dari waktu saat ini.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                <span>Foto memperlihatkan kondisi pangan dengan jelas.</span>
              </li>
            </ul>
          </div>

          <div className="portal-surface p-5">
            <h3 className="font-heading text-sm font-bold text-[#0f172a]">Asisten Percakapan</h3>
            <p className="mt-1 mb-4 text-xs leading-relaxed text-[#475569]">
              Anda juga dapat membuat draft donasi langsung lewat asisten percakapan.
            </p>
            <button
              type="button"
              onClick={() => setIsChatOpen(true)}
              className="rescue-action rescue-action-primary motion-action w-full text-xs"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>Buka Asisten</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
