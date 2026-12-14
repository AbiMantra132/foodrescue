import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Download,
  Plus,
  X,
} from 'lucide-react';
import { useProvider, type SurplusItem, type SurplusStatus } from '../ProviderContext';
import { ModalShell } from '../../../components/ui/ModalShell';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';

type FilterKey = 'all' | 'aktif' | 'diklaim' | 'selesai';

const PAGE_SIZE = 6;

function StatusPill({ status }: { status: SurplusStatus }) {
  switch (status) {
    case 'siap-jemput':
      return (
        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-[#ecfdf3] px-2 py-0.5 text-xs font-semibold text-[#166534]">
          Tayang
        </span>
      );
    case 'menunggu-kurir':
    case 'dalam-penjemputan':
      return (
        <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
          Diklaim
        </span>
      );
    case 'tersalurkan':
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-[#e6e4dd] bg-[#f5f4ed] px-2 py-0.5 text-xs font-semibold text-[#0f172a]">
          <CheckCircle2 className="size-3 text-[#15803d]" aria-hidden="true" />
          Tersalurkan
        </span>
      );
    case 'ditolak':
      return (
        <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
          Ditolak
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded-md border border-[#e6e4dd] bg-white px-2 py-0.5 text-xs font-semibold text-[#475569]">
          Perlu Verifikasi
        </span>
      );
  }
}

export default function ProviderSurplus() {
  const navigate = useNavigate();
  const { surplusList, loading, updateSurplus, deleteSurplus, accountData } = useProvider();

  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'deadline' | 'name' | 'quantity'>('deadline');
  const [page, setPage] = useState(1);
  const [detailItem, setDetailItem] = useState<SurplusItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [ubahStokItem, setUbahStokItem] = useState<SurplusItem | null>(null);
  const [qtyInput, setQtyInput] = useState<number>(0);
  const [savingQty, setSavingQty] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2500);
  };

  const aktifCount = surplusList.filter((i) => i.status === 'siap-jemput').length;
  const diklaimCount = surplusList.filter(
    (i) => i.status === 'menunggu-kurir' || i.status === 'dalam-penjemputan'
  ).length;
  const tersalurkanCount = surplusList.filter((i) => i.status === 'tersalurkan').length;

  const filters: { key: FilterKey; label: string }[] = [
    { key: 'all', label: `Semua (${surplusList.length})` },
    { key: 'aktif', label: `Tersedia (${aktifCount})` },
    { key: 'diklaim', label: `Sedang Diklaim (${diklaimCount})` },
    { key: 'selesai', label: `Tersalurkan (${tersalurkanCount})` },
  ];

  const filtered = useMemo(() => {
    let list = [...surplusList];
    if (activeFilter === 'aktif') list = list.filter((i) => i.status === 'siap-jemput');
    else if (activeFilter === 'diklaim')
      list = list.filter(
        (i) => i.status === 'menunggu-kurir' || i.status === 'dalam-penjemputan'
      );
    else if (activeFilter === 'selesai') list = list.filter((i) => i.status === 'tersalurkan');

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.batchId.toLowerCase().includes(q)
      );
    }

    if (sortOrder === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === 'quantity') {
      list.sort((a, b) => b.quantity - a.quantity);
    } else {
      list.sort((a, b) => {
        const ta = a.pickupDeadlineRaw ? new Date(a.pickupDeadlineRaw).getTime() : 0;
        const tb = b.pickupDeadlineRaw ? new Date(b.pickupDeadlineRaw).getTime() : 0;
        return ta - tb;
      });
    }

    return list;
  }, [surplusList, activeFilter, search, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleExportLog() {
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
    link.download = `surplus_log_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function handleSaveQty() {
    if (!ubahStokItem || savingQty) return;
    setSavingQty(true);
    const res = await updateSurplus(ubahStokItem.id, { quantity: qtyInput });
    setSavingQty(false);
    setUbahStokItem(null);
    showToast(res.success ? 'Berat donasi diperbarui.' : res.message || 'Gagal memperbarui.');
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteId || deleting) return;
    setDeleting(true);
    const res = await deleteSurplus(confirmDeleteId);
    setDeleting(false);
    setConfirmDeleteId(null);
    setDetailItem(null);
    showToast(res.success ? 'Batch donasi dihapus.' : res.message || 'Gagal menghapus.');
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
      {toastMsg && (
        <div
          role="status"
          className="motion-enter fixed top-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-[#166534] bg-[#15803d] px-4 py-3 text-xs font-semibold text-white shadow-lg"
        >
          <CheckCircle className="size-4" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      <ModalShell open={detailItem !== null} onClose={() => setDetailItem(null)} titleId="surplus-detail-title">
        {detailItem && (
          <div>
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-[#64748b]">{detailItem.batchId}</p>
                <h3 id="surplus-detail-title" className="font-heading mt-0.5 text-base font-bold text-[#0f172a]">
                  {detailItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="inline-flex size-10 items-center justify-center rounded-lg text-[#475569] hover:bg-[#f5f4ed]"
                aria-label="Tutup modal detail"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <DonationPhoto
              src={detailItem.photo}
              title={detailItem.name}
              className="mb-4 aspect-[16/9] w-full rounded-xl object-cover"
            />
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Kategori</dt>
                <dd className="font-semibold text-[#0f172a]">{detailItem.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Jumlah</dt>
                <dd className="font-semibold text-[#0f172a]">
                  {detailItem.quantity} {detailItem.unit}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Batas Waktu</dt>
                <dd className="font-semibold text-[#0f172a]">{detailItem.deadline}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#475569]">Asal</dt>
                <dd className="font-semibold text-[#0f172a]">{detailItem.source}</dd>
              </div>
            </dl>
                  {detailItem.reviewNote && (
                    <div className="mt-3 rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] p-3 text-xs text-[#475569]">
                      <span className="block font-semibold text-[#0f172a]">Catatan Verifikator</span>
                      <span className="mt-0.5 block">{detailItem.reviewNote}</span>
                    </div>
                  )}
                  <div className="mt-5 flex gap-2.5">
                    {!detailItem.hasActiveClaim && detailItem.status !== 'tersalurkan' && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(detailItem.id)}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rose-200 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    )}
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="rescue-action rescue-action-primary motion-action flex-1"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        titleId="confirm-delete-title"
        maxWidthClass="max-w-sm"
      >
        <h3 id="confirm-delete-title" className="font-heading text-base font-bold text-[#0f172a]">
          Hapus Batch Donasi?
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
          Data donasi yang dihapus tidak dapat dipulihkan dan tidak lagi tampil bagi pengelola.
        </p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="rescue-action rescue-action-secondary flex-1"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={deleting}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </ModalShell>

      <ModalShell
        open={ubahStokItem !== null}
        onClose={() => setUbahStokItem(null)}
        titleId="ubah-stok-title"
        maxWidthClass="max-w-sm"
      >
        {ubahStokItem && (
          <div>
            <div className="mb-3 flex items-start justify-between">
              <h3 id="ubah-stok-title" className="font-heading text-base font-bold text-[#0f172a]">
                Ubah Berat Donasi
              </h3>
              <button
                type="button"
                onClick={() => setUbahStokItem(null)}
                className="inline-flex size-10 items-center justify-center rounded-lg text-[#475569] hover:bg-[#f5f4ed]"
                aria-label="Tutup ubah berat"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mb-4 text-xs text-[#475569]">{ubahStokItem.name}</p>
            <label htmlFor="stok-input" className="mb-1.5 block text-sm font-semibold text-[#0f172a]">
              Berat ({ubahStokItem.unit})
            </label>
            <input
              id="stok-input"
              type="number"
              min={0.1}
              step="0.1"
              value={qtyInput}
              onChange={(e) => setQtyInput(Number(e.target.value))}
              className="portal-input"
            />
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setUbahStokItem(null)}
                className="rescue-action rescue-action-secondary flex-1"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveQty}
                disabled={savingQty || qtyInput <= 0}
                className="rescue-action rescue-action-primary motion-action flex-1 disabled:opacity-50"
              >
                {savingQty ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6e4dd] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#475569]">{accountData.name}</p>
          <h1 className="font-heading mt-0.5 text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Surplus Saya
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola ketersediaan donasi dan status klaim pengelola.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportLog}
            disabled={surplusList.length === 0}
            className="rescue-action rescue-action-secondary motion-action disabled:opacity-50"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>Ekspor Log</span>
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

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Batch', value: `${surplusList.length} Batch` },
          { label: 'Tersedia', value: `${aktifCount} Batch` },
          { label: 'Sedang Diklaim', value: `${diklaimCount} Batch` },
          { label: 'Tersalurkan', value: `${tersalurkanCount} Batch` },
        ].map(({ label, value }) => (
          <div key={label} className="portal-surface p-4">
            <p className="text-xs font-medium text-[#475569]">{label}</p>
            <p className="font-heading mt-1 text-xl font-extrabold text-[#0f172a] tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <span className="sr-only">Cari surplus</span>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama makanan, kategori, atau kode batch..."
            className="portal-input pl-10 pr-4"
          />
        </label>

        <label className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#475569]">Urutkan:</span>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'deadline' | 'name' | 'quantity')}
            className="landing-field px-3 text-xs font-semibold"
          >
            <option value="deadline">Batas Waktu Terdekat</option>
            <option value="name">Nama A-Z</option>
            <option value="quantity">Berat Terbanyak</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => {
              setActiveFilter(f.key);
              setPage(1);
            }}
            className={`min-h-11 rounded-xl border px-4 text-xs font-semibold transition-colors ${
              activeFilter === f.key
                ? 'border-[#15803d] bg-[#15803d] text-white'
                : 'border-[#e6e4dd] bg-white text-[#475569] hover:bg-[#f5f4ed] hover:text-[#0f172a]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p role="status" className="portal-surface p-10 text-center text-sm text-[#475569]">
          Memuat daftar surplus...
        </p>
      ) : paged.length === 0 ? (
        <div className="portal-surface border-dashed p-10 text-center text-sm text-[#475569]">
          Tidak ada surplus yang sesuai dengan filter saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paged.map((item) => (
            <article
              key={item.id}
              className="motion-card flex flex-col gap-4 rounded-xl border border-[#e6e4dd] bg-white p-4 sm:flex-row"
            >
              <div className="relative shrink-0 overflow-hidden rounded-lg bg-[#f5f4ed] sm:w-32">
                <DonationPhoto
                  src={item.photo}
                  title={item.name}
                  className="aspect-[16/10] w-full object-cover sm:h-full"
                />
                <div className="absolute top-2 left-2">
                  <StatusPill status={item.status} />
                </div>
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-[#475569]">
                      {item.category} · <span className="font-mono">{item.batchId}</span>
                    </span>
                    <span className="shrink-0 rounded-md bg-[#ecfdf3] px-2 py-0.5 text-xs font-bold text-[#166534]">
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                  <h2 className="mt-1 truncate font-heading text-sm font-bold text-[#0f172a]">
                    {item.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#475569]">
                    <Clock className="size-3.5" aria-hidden="true" />
                    <span>{item.deadline}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e6e4dd] pt-2.5">
                  {(item.status === 'siap-jemput' || item.status === 'menunggu-verifikasi') && (
                    <button
                      type="button"
                      onClick={() => {
                        setQtyInput(item.quantity);
                        setUbahStokItem(item);
                      }}
                      className="inline-flex min-h-10 items-center rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] px-3 text-xs font-semibold text-[#0f172a] hover:bg-[#f5f4ed]"
                    >
                      Ubah Berat
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className="inline-flex min-h-10 items-center rounded-lg bg-[#15803d] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
                  >
                    Detail
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <p className="text-xs text-[#475569]">
          Menampilkan <strong className="text-[#0f172a]">{paged.length}</strong> dari{' '}
          <strong className="text-[#0f172a]">{filtered.length}</strong> batch donasi
        </p>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-[#e6e4dd] bg-white text-[#475569] hover:bg-[#f5f4ed] disabled:opacity-40"
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`inline-flex size-10 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                page === p
                  ? 'bg-[#15803d] text-white'
                  : 'border border-[#e6e4dd] bg-white text-[#475569] hover:bg-[#f5f4ed]'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-[#e6e4dd] bg-white text-[#475569] hover:bg-[#f5f4ed] disabled:opacity-40"
            aria-label="Halaman berikutnya"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
