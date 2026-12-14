import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Clock,
  Scale,
  Package,
  Phone,
  Headphones,
  CheckCircle2,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { usePengelola } from '../PengelolaContext';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';
import { LocationMap } from '../../../components/map/LocationMap';

export function PengelolaDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { surplusList, loadingSurplus, createClaim, setIsChatModalOpen } = usePengelola();

  const item = surplusList.find((s) => s.id === id);

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [pickupNote, setPickupNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!item) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center">
        <div className="portal-surface p-10">
          <h1 className="font-heading text-lg font-bold text-[#0f172a]">
            {loadingSurplus ? 'Memuat rincian surplus...' : 'Batch surplus tidak ditemukan'}
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            {loadingSurplus
              ? 'Sedang mengambil data donasi terbaru dari server.'
              : 'Item mungkin sudah diklaim pihak lain atau melewati batas pengambilan.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/pengelola/ringkasan')}
            className="rescue-action rescue-action-primary mt-5 text-xs"
          >
            Kembali ke Daftar Surplus
          </button>
        </div>
      </div>
    );
  }

  const handleConfirmClaim = async () => {
    if (!isConfirmed || submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    const res = await createClaim(item, pickupNote.trim() || undefined);
    setSubmitting(false);

    if (res.success) {
      navigate('/pengelola/klaim');
    } else if (res.message) {
      setErrorMsg(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e6e4dd] pb-4">
        <button
          type="button"
          onClick={() => navigate('/pengelola/ringkasan')}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#e6e4dd] bg-white px-3.5 text-xs font-semibold text-[#0f172a] transition-colors hover:bg-[#f5f4ed]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Kembali ke Katalog</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#64748b]">
          <span>Batch:</span>
          <span className="font-mono font-bold text-[#0f172a]">{item.batchId}</span>
        </div>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-5 lg:col-span-8">
          <div className="portal-surface overflow-hidden">
            <div className="relative h-72 w-full bg-[#f5f4ed] sm:h-80">
              <DonationPhoto
                src={item.image}
                title={item.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

              <div className="absolute top-4 left-4 flex items-center gap-2">
                <span className="rounded-md bg-[#15803d] px-2.5 py-1 text-[11px] font-semibold text-white">
                  {item.status}
                </span>
                <span className="rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a]">
                  {item.storage}
                </span>
              </div>

              <div className="absolute right-4 bottom-4 left-4">
                <h1 className="font-heading text-xl font-extrabold text-white sm:text-2xl">
                  {item.title}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-200">
                  <MapPin className="size-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>{item.address || item.area}</span>
                </p>
              </div>
            </div>
          </div>

          <section className="portal-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ecfdf3] text-[#15803d]">
                <Building2 className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0f172a]">{item.providerFullName}</h2>
                <p className="mt-0.5 text-xs text-[#475569]">
                  {item.address || 'Alamat lengkap tersedia setelah konfirmasi'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {item.pic && (
                <a
                  href={`tel:${item.pic}`}
                  className="rescue-action rescue-action-secondary text-xs"
                >
                  <Phone className="size-3.5 text-[#15803d]" aria-hidden="true" />
                  <span>{item.pic}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => setIsChatModalOpen(true)}
                className="rescue-action rescue-action-secondary text-xs"
              >
                <Headphones className="size-3.5 text-[#15803d]" aria-hidden="true" />
                <span>Tanya Asisten</span>
              </button>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="portal-surface p-3.5">
              <div className="text-[11px] font-medium text-[#64748b]">Total Berat</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#0f172a]">
                <Scale className="size-4 text-[#15803d]" aria-hidden="true" />
                <span>{item.totalWeight}</span>
              </div>
            </div>

            <div className="portal-surface p-3.5">
              <div className="text-[11px] font-medium text-[#64748b]">Kategori</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[#0f172a]">
                <Package className="size-4 text-[#15803d]" aria-hidden="true" />
                <span>{item.storage}</span>
              </div>
            </div>

            <div className="portal-surface p-3.5">
              <div className="text-[11px] font-medium text-[#64748b]">Batas Ambil</div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#b45309]">
                <Clock className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.deadline}</span>
              </div>
            </div>

            <div className="portal-surface p-3.5">
              <div className="text-[11px] font-medium text-[#64748b]">Asal Surplus</div>
              <div className="mt-1 truncate text-sm font-bold text-[#0f172a]">
                {item.cookTime}
              </div>
            </div>
          </div>

          <section className="portal-surface space-y-3 p-5">
            <h2 className="font-heading text-sm font-bold text-[#0f172a]">
              Lokasi Penjemputan Penyedia
            </h2>
            <LocationMap
              latitude={item.latitude}
              longitude={item.longitude}
              address={item.address || item.area}
              markerTitle={item.providerFullName}
              heightClass="h-56"
            />
          </section>

          <section className="portal-surface space-y-3 p-5">
            <h2 className="font-heading text-sm font-bold text-[#0f172a]">
              Deskripsi & Catatan Penyimpanan
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              {item.temperatureInfo || 'Tidak ada catatan tambahan dari penyedia.'}
            </p>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#e6e4dd] bg-[#f5f4ed] p-3.5 text-xs text-[#475569]">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
              <span>
                Pastikan armada posko membawa wadah bersih serta memeriksa kondisi segel dan suhu saat serah terima berlangsung.
              </span>
            </div>
          </section>
        </div>

        <aside className="col-span-12 lg:sticky lg:top-24 lg:col-span-4">
          <div className="portal-surface space-y-4 p-5">
            <div className="border-b border-[#e6e4dd] pb-3">
              <h2 className="font-heading text-base font-bold text-[#0f172a]">
                Ringkasan klaim
              </h2>
              <p className="mt-0.5 text-xs text-[#475569]">
                Pengajuan klaim mencakup satu batch utuh.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748b]">Kode Batch</span>
                <span className="font-mono font-bold text-[#0f172a]">{item.batchId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Berat Total</span>
                <span className="font-bold text-[#15803d]">{item.totalWeight}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Batas Waktu</span>
                <span className="font-semibold text-[#0f172a]">{item.deadline}</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="detail-pickup-note"
                className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
              >
                Catatan Penjemputan (Opsional)
              </label>
              <textarea
                id="detail-pickup-note"
                rows={3}
                value={pickupNote}
                onChange={(e) => setPickupNote(e.target.value)}
                placeholder="Tuliskan perkiraan waktu tiba atau kontak relawan yang bertugas..."
                className="portal-input min-h-[84px] resize-none text-xs"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[#475569]">
              <input
                type="checkbox"
                checked={isConfirmed}
                onChange={(e) => setIsConfirmed(e.target.checked)}
                className="mt-0.5 size-4 rounded border-[#d6d3cb] text-[#15803d] focus:ring-[#15803d]"
              />
              <span className="leading-snug">
                Saya menyatakan posko siap menjemput dan menyalurkan pangan sebelum batas waktu pengambilan.
              </span>
            </label>

            {errorMsg && (
              <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleConfirmClaim}
                disabled={!isConfirmed || submitting}
                className="rescue-action rescue-action-primary motion-action w-full text-xs disabled:opacity-45"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>{submitting ? 'Memproses...' : 'Ajukan Klaim Batch'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/pengelola/ringkasan')}
                className="rescue-action rescue-action-secondary w-full text-xs"
              >
                Kembali ke Katalog
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PengelolaDetail;
