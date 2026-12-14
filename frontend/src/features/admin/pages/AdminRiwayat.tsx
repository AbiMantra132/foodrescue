import { useState, useMemo } from 'react';
import {
  Download,
  Search,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAdmin, AdminHistoryItem } from '../AdminContext';
import { ModalShell } from '../../../components/ui/ModalShell';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';

export function AdminRiwayat() {
  const { historyList, profile, showToast } = useAdmin();

  const [selectedTab, setSelectedTab] = useState<'Semua' | 'disetujui' | 'ditolak'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [activeLogItem, setActiveLogItem] = useState<AdminHistoryItem | null>(null);

  const totalCount = historyList.length;
  const approvedCount = historyList.filter((h) => h.status === 'disetujui').length;
  const rejectedCount = historyList.filter((h) => h.status === 'ditolak').length;

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return historyList.filter((item) => {
      if (selectedTab !== 'Semua' && item.status !== selectedTab) return false;
      if (q) {
        const match =
          item.code.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.partner.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [historyList, selectedTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const displayedItems = filteredHistory.slice(startIndex, startIndex + itemsPerPage);
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);

  const handleDownloadReport = () => {
    const csvRows = [
      'ID,Batch,Kategori,Makanan,Detail,Mitra Penyedia,Kota,Waktu,Respon,Status,Catatan',
      ...filteredHistory.map(
        (h) =>
          `"${h.id}","${h.code}","${h.category}","${h.title}","${h.detail}","${h.partner}","${h.partnerCity}","${h.timeString}","${h.responseTimeSLA}","${h.statusLabel}","${h.notes || ''}"`
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan_verifikasi_surplus_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Laporan riwayat kurasi berhasil diunduh');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Riwayat Verifikasi
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Log keputusan kurasi kelayakan pangan dari seluruh batch yang telah diperiksa.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="rescue-action rescue-action-secondary motion-action self-start text-xs sm:self-auto"
        >
          <Download className="size-4 text-[#475569]" aria-hidden="true" />
          <span>Unduh Laporan CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="portal-surface flex items-start justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Total Batch Direview</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-3xl font-extrabold text-[#0f172a]">
                {totalCount}
              </span>
              <span className="text-xs text-[#64748b]">batch</span>
            </div>
          </div>
          <div className="grid size-9 place-items-center rounded-lg bg-[#f5f4ed] text-[#0f172a]">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </div>
        </div>

        <div className="portal-surface flex items-start justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Disetujui</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-3xl font-extrabold text-[#15803d]">
                {approvedCount}
              </span>
              <span className="text-xs text-[#64748b]">batch tayang</span>
            </div>
          </div>
          <div className="grid size-9 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </div>
        </div>

        <div className="portal-surface flex items-start justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Ditolak</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-3xl font-extrabold text-rose-700">
                {rejectedCount}
              </span>
              <span className="text-xs text-[#64748b]">batch</span>
            </div>
          </div>
          <div className="grid size-9 place-items-center rounded-lg bg-rose-50 text-rose-700">
            <XCircle className="size-4" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-[#e6e4dd] bg-[#f5f4ed] p-1 text-xs">
          {[
            { id: 'Semua' as const, label: `Semua (${totalCount})` },
            { id: 'disetujui' as const, label: `Disetujui (${approvedCount})` },
            { id: 'ditolak' as const, label: `Ditolak (${rejectedCount})` },
          ].map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedTab(tab.id);
                  setCurrentPage(1);
                }}
                className={`min-h-10 rounded-lg px-3.5 font-semibold transition-colors ${
                  active ? 'bg-white text-[#0f172a] shadow-xs' : 'text-[#475569] hover:text-[#0f172a]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari kode batch, makanan, atau mitra..."
            className="portal-input pl-10 pr-4 text-xs sm:w-72"
          />
        </div>
      </div>

      <div className="portal-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e6e4dd] bg-[#f5f4ed] text-[11px] font-bold uppercase tracking-wider text-[#475569]">
              <tr>
                <th className="px-4 py-3.5">Batch & Pratinjau</th>
                <th className="px-4 py-3.5">Surplus Makanan</th>
                <th className="px-4 py-3.5">Mitra Penyedia</th>
                <th className="px-4 py-3.5">Waktu Pemeriksaan</th>
                <th className="px-4 py-3.5">Status Kurasi</th>
                <th className="px-4 py-3.5 text-right">Rincian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1efe8] text-[#0f172a]">
              {displayedItems.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-[#fcfbf8]">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="size-11 shrink-0 overflow-hidden rounded-lg border border-[#e6e4dd] bg-[#f5f4ed]">
                        <DonationPhoto
                          src={item.image}
                          title={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="font-mono text-xs font-bold text-[#0f172a]">{item.code}</div>
                        <div className="mt-0.5 text-[11px] text-[#64748b]">{item.category}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="text-xs font-bold leading-snug">{item.title}</div>
                    <div
                      className={`mt-0.5 text-[11px] ${
                        item.isRedDetail ? 'font-semibold text-rose-700' : 'text-[#475569]'
                      }`}
                    >
                      {item.detail}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="text-xs font-semibold text-[#0f172a]">{item.partner}</div>
                    <div className="mt-0.5 text-[11px] text-[#64748b]">{item.partnerCity}</div>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="text-xs text-[#0f172a]">{item.timeString}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#166534]">
                      {item.responseTimeSLA}
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ${
                        item.status === 'disetujui'
                          ? 'bg-[#ecfdf3] text-[#166534]'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.statusLabel}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setActiveLogItem(item)}
                      className="rescue-action rescue-action-secondary px-3 text-xs"
                    >
                      Catatan Log
                    </button>
                  </td>
                </tr>
              ))}

              {displayedItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#475569]">
                    Tidak ada data riwayat yang sesuai dengan pencarian atau filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#e6e4dd] p-4 text-xs text-[#475569] sm:flex-row">
          <div>
            Menampilkan {filteredHistory.length > 0 ? startIndex + 1 : 0} -{' '}
            {Math.min(startIndex + itemsPerPage, filteredHistory.length)} dari {filteredHistory.length} data kurasi
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={safePage === 1}
              className="min-h-9 rounded-md border border-[#e6e4dd] px-2.5 text-xs font-medium hover:bg-[#f5f4ed] disabled:opacity-40"
            >
              Sebelumnya
            </button>

            {pageNumbers.map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`size-9 rounded-md text-xs font-bold transition-colors ${
                  safePage === page
                    ? 'bg-[#15803d] text-white'
                    : 'border border-[#e6e4dd] text-[#0f172a] hover:bg-[#f5f4ed]'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={safePage === totalPages}
              className="min-h-9 rounded-md border border-[#e6e4dd] px-2.5 text-xs font-medium hover:bg-[#f5f4ed] disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>

      <ModalShell
        open={Boolean(activeLogItem)}
        onClose={() => setActiveLogItem(null)}
        titleId="admin-log-detail-title"
      >
        {activeLogItem && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#e6e4dd] pb-3">
              <div className="flex items-center gap-2">
                <span id="admin-log-detail-title" className="font-mono text-sm font-bold text-[#0f172a]">
                  {activeLogItem.code}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    activeLogItem.status === 'disetujui'
                      ? 'bg-[#ecfdf3] text-[#166534]'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {activeLogItem.statusLabel}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Nama Makanan</span>
                <span className="font-bold text-[#0f172a]">{activeLogItem.title}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Mitra Penyedia</span>
                <span className="font-semibold text-[#0f172a]">{activeLogItem.partner}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Waktu Verifikasi</span>
                <span className="font-mono text-[#0f172a]">{activeLogItem.timeString}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Petugas Sesi</span>
                <span className="font-semibold text-[#0f172a]">
                  {profile.name} ({profile.nip})
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#0f172a]">Catatan Keputusan</span>
              <p className="rounded-xl border border-[#e6e4dd] bg-[#f5f4ed] p-3 text-xs leading-relaxed text-[#475569]">
                {activeLogItem.notes || activeLogItem.detail}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveLogItem(null)}
              className="rescue-action rescue-action-primary w-full text-xs"
            >
              Tutup
            </button>
          </div>
        )}
      </ModalShell>
    </div>
  );
}

export default AdminRiwayat;
