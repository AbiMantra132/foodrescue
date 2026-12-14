import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Archive,
  Heart,
  PackageCheck,
  ChevronRight,
  Clock,
  CheckCircle2,
  Download,
  Plus,
  X,
} from 'lucide-react';
import { useProvider, type SurplusItem } from '../ProviderContext';
import { ModalShell } from '../../../components/ui/ModalShell';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';

function StatusBadge({ status }: { status: SurplusItem['status'] }) {
  switch (status) {
    case 'siap-jemput':
      return (
        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold text-[#166534]">
          Tayang
        </span>
      );
    case 'menunggu-kurir':
    case 'dalam-penjemputan':
      return (
        <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          Sudah Diklaim
        </span>
      );
    case 'tersalurkan':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#e6e4dd] bg-[#f5f4ed] px-2.5 py-1 text-xs font-semibold text-[#0f172a]">
          <CheckCircle2 className="size-3.5 text-[#15803d]" aria-hidden="true" />
          Tersalurkan
        </span>
      );
    case 'ditolak':
      return (
        <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
          Ditolak
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md border border-[#e6e4dd] bg-white px-2.5 py-1 text-xs font-semibold text-[#475569]">
          Perlu Verifikasi
        </span>
      );
  }
}

export default function ProviderRingkasan() {
  const navigate = useNavigate();
  const { surplusList, accountData, loading, error, refreshSurplus } = useProvider();
  const [modalItem, setModalItem] = useState<SurplusItem | null>(null);

  const aktifCount = surplusList.filter((item) => item.status === 'siap-jemput').length;
  const diklaimCount = surplusList.filter(
    (item) => item.status === 'menunggu-kurir' || item.status === 'dalam-penjemputan'
  ).length;
  const tersalurkanTotal = surplusList
    .filter((item) => item.status === 'tersalurkan')
    .reduce((acc, item) => acc + item.quantity, 0);

  const activeSurplus = surplusList
    .filter(
      (item) =>
        item.status === 'siap-jemput' ||
        item.status === 'menunggu-kurir' ||
        item.status === 'menunggu-verifikasi'
    )
    .slice(0, 2);

  const recentActivity = surplusList.slice(0, 4);

  const handleExportReport = () => {
    const csvRows = [
      'ID,Batch,Nama,Kategori,Berat,Satuan,Status,Batas Ambil,Asal',
      ...surplusList.map(
        (s) =>
          `"${s.id}","${s.batchId}","${s.name}","${s.category}","${s.quantity}","${s.unit}","${s.status}","${s.deadline}","${s.source}"`
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ringkasan_surplus_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      <ModalShell open={modalItem !== null} onClose={() => setModalItem(null)} titleId="detail-batch-title">
        {modalItem && (
          <div>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-[#64748b]">{modalItem.batchId}</p>
                <h3 id="detail-batch-title" className="font-heading mt-0.5 text-base font-bold text-[#0f172a]">
                  {modalItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalItem(null)}
                className="inline-flex size-10 items-center justify-center rounded-lg text-[#475569] hover:bg-[#f5f4ed]"
                aria-label="Tutup rincian"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <DonationPhoto
              src={modalItem.photo}
              title={modalItem.name}
              className="mb-4 aspect-[16/9] w-full rounded-xl object-cover"
            />
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Kategori</dt>
                <dd className="font-semibold text-[#0f172a]">{modalItem.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Berat bersih</dt>
                <dd className="font-semibold text-[#0f172a]">
                  {modalItem.quantity} {modalItem.unit}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Batas pengambilan</dt>
                <dd className="font-semibold text-[#0f172a]">{modalItem.deadline}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Asal surplus</dt>
                <dd className="font-semibold text-[#0f172a]">{modalItem.source}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setModalItem(null)}
              className="rescue-action rescue-action-primary motion-action mt-5 w-full"
            >
              Tutup
            </button>
          </div>
        )}
      </ModalShell>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6e4dd] pb-5">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Pantau ketersediaan batch donasi dan penyaluran milik {accountData.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportReport}
            disabled={surplusList.length === 0}
            className="rescue-action rescue-action-secondary motion-action disabled:opacity-50"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Ekspor Laporan</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/provider/surplus/baru')}
            className="rescue-action rescue-action-primary motion-action"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah donasi</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={refreshSurplus} className="font-semibold underline">
            Muat ulang
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="portal-surface p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#475569]">Tersedia untuk Diklaim</span>
            <span className="grid size-8 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
              <Archive className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#0f172a] tabular-nums">
            {aktifCount} Batch
          </p>
          <p className="mt-1 text-xs text-[#64748b]">Menunggu klaim pengelola</p>
        </div>

        <div className="portal-surface p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#475569]">Sedang Diklaim</span>
            <span className="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
              <PackageCheck className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#0f172a] tabular-nums">
            {diklaimCount} Batch
          </p>
          <p className="mt-1 text-xs text-[#64748b]">Menunggu konfirmasi pengambilan</p>
        </div>

        <div className="portal-surface p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#475569]">Total Tersalurkan</span>
            <span className="grid size-8 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
              <Heart className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-[#0f172a] tabular-nums">
            {tersalurkanTotal} Kg
          </p>
          <p className="mt-1 text-xs text-[#64748b]">Tercatat selesai diambil</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section aria-labelledby="surplus-aktif-heading">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 id="surplus-aktif-heading" className="font-heading text-base font-bold text-[#0f172a]">
                Batch Aktif Terbaru
              </h2>
              <Link to="/provider/surplus" className="landing-text-link">
                <span>Lihat semua</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <p role="status" className="portal-surface p-8 text-center text-sm text-[#475569]">
                Memuat data donasi makanan...
              </p>
            ) : activeSurplus.length === 0 ? (
              <div className="portal-surface border-dashed p-8 text-center">
                <p className="text-sm font-semibold text-[#0f172a]">Belum ada batch aktif</p>
                <p className="mt-1 mb-4 text-xs text-[#475569]">
                  Tambahkan donasi makanan baru agar tampil di katalog pengelola.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/provider/surplus/baru')}
                  className="rescue-action rescue-action-primary motion-action"
                >
                  Tambah donasi
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeSurplus.map((item) => (
                  <article
                    key={item.id}
                    className="motion-card overflow-hidden rounded-xl border border-[#e6e4dd] bg-white"
                  >
                    <div className="relative bg-[#f5f4ed]">
                      <DonationPhoto
                        src={item.photo}
                        title={item.name}
                        className="aspect-[16/9] w-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5">
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <h3 className="truncate font-heading text-sm font-bold text-[#0f172a]">
                          {item.name}
                        </h3>
                        <span className="shrink-0 rounded-md bg-[#ecfdf3] px-2 py-0.5 text-xs font-bold text-[#166534]">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                      <p className="mb-3 truncate text-xs text-[#475569]">
                        {item.source} · {item.description}
                      </p>
                      <div className="flex items-center justify-between gap-2 border-t border-[#e6e4dd] pt-3">
                        <span className="flex items-center gap-1 text-xs text-[#475569]">
                          <Clock className="size-3.5" aria-hidden="true" />
                          <span>{item.deadline}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setModalItem(item)}
                          className="inline-flex min-h-10 items-center rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] px-3 text-xs font-semibold text-[#0f172a] transition-colors hover:bg-[#f5f4ed]"
                        >
                          Detail Batch
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="riwayat-terbaru-heading" className="portal-surface p-5">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#e6e4dd] pb-3">
              <div>
                <h2 id="riwayat-terbaru-heading" className="font-heading text-base font-bold text-[#0f172a]">
                  Daftar Batch Terakhir
                </h2>
                <p className="text-xs text-[#475569]">
                  Ringkasan batch terbaru milik {accountData.name}.
                </p>
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#475569]">
                Belum ada data batch donasi.
              </p>
            ) : (
              <ul className="divide-y divide-[#e6e4dd]">
                {recentActivity.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0f172a]">
                        {item.name} ({item.quantity} {item.unit})
                      </p>
                      <p className="truncate text-xs text-[#475569]">
                        {item.source} · Batas {item.deadline}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="portal-surface p-5">
            <h3 className="font-heading text-sm font-bold text-[#0f172a]">
              Daftar Periksa Penyerahan
            </h3>
            <p className="mt-1 mb-4 text-xs text-[#475569]">
              Pastikan ketentuan berikut terpenuhi sebelum jadwal pengambilan.
            </p>
            <ul className="space-y-3">
              {[
                'Keterangan jenis makanan dan asal surplus terisi benar.',
                'Kemasan primer tertutup bersih dan tidak bocor.',
                'Batas waktu pengambilan realistis bagi armada pengelola.',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-xs leading-relaxed text-[#475569]">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
