import { useState, useMemo } from 'react';
import {
  RotateCcw,
  Search,
  Check,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { useAdmin } from '../AdminContext';
import { ModalShell } from '../../../components/ui/ModalShell';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';
import { LocationMap } from '../../../components/map/LocationMap';

export function AdminVerifikasi() {
  const {
    queueList,
    historyList,
    loading,
    selectedItem,
    selectForInspection,
    toggleChecklist,
    approveBatch,
    rejectBatch,
    requestRevision,
    refreshQueue,
    profile,
  } = useAdmin();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'Semua' | 'Menunggu' | 'Mendesak'>('Semua');
  const [visibleCount, setVisibleCount] = useState(4);

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('Kemasan Rusak');
  const [rejectNotes, setRejectNotes] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const antreanCount = queueList.length;
  const mendesakCount = queueList.filter((q) => q.isUrgent).length;
  const menungguCount = queueList.filter((q) => q.status === 'belum_diperiksa').length;
  const approvedHistoryCount = historyList.filter((h) => h.status === 'disetujui').length;

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return queueList.filter((item) => {
      const matchSearch =
        !q ||
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.partner.toLowerCase().includes(q);

      let matchFilter = true;
      if (selectedFilter === 'Menunggu') matchFilter = item.status === 'belum_diperiksa';
      else if (selectedFilter === 'Mendesak') matchFilter = item.isUrgent;

      return matchSearch && matchFilter;
    });
  }, [queueList, searchQuery, selectedFilter]);

  const displayedQueue = filteredQueue.slice(0, visibleCount);

  const isChecklistComplete = Boolean(
    selectedItem?.checklist.packaging &&
      selectedItem?.checklist.visualAroma &&
      selectedItem?.checklist.timeRemaining
  );

  const handleApprove = () => {
    if (!selectedItem || !isChecklistComplete) return;
    approveBatch(selectedItem);
  };

  const handleConfirmReject = () => {
    if (!selectedItem) return;
    if (!rejectNotes.trim()) {
      setRejectError('Isi catatan verifikasi.');
      return;
    }
    rejectBatch(selectedItem, rejectReason, rejectNotes);
    setIsRejectModalOpen(false);
    setRejectNotes('');
    setRejectError(null);
  };

  const handleConfirmRevision = () => {
    if (!selectedItem) return;
    if (!rejectNotes.trim()) {
      setRejectError('Catatan revisi wajib diisi agar mitra mengetahui bagian yang perlu diperbaiki.');
      return;
    }
    requestRevision(selectedItem, rejectNotes);
    setIsRejectModalOpen(false);
    setRejectNotes('');
    setRejectError(null);
  };

  const checklistItems: Array<{
    key: 'packaging' | 'visualAroma' | 'timeRemaining';
    label: string;
  }> = [
    { key: 'packaging', label: 'Kemasan Rapat & Tersegel' },
    { key: 'visualAroma', label: 'Kondisi Visual & Kelayakan Fisik Baik' },
    { key: 'timeRemaining', label: 'Waktu Sisa Pengambilan Cukup (>2 Jam)' },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Verifikasi Surplus
          </h1>
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            {antreanCount} Perlu Review
          </span>
        </div>

        <button
          type="button"
          onClick={refreshQueue}
          className="rescue-action rescue-action-secondary motion-action self-start text-xs sm:self-auto"
        >
          <RotateCcw className="size-3.5 text-[#15803d]" aria-hidden="true" />
          <span>{loading ? 'Memuat...' : 'Segarkan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="portal-surface flex items-center justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Dalam Antrean</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[#0f172a]">
              {antreanCount} Batch
            </div>
          </div>
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            {mendesakCount} Prioritas
          </span>
        </div>

        <div className="portal-surface flex items-center justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Belum Diperiksa</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[#15803d]">
              {menungguCount} Batch
            </div>
          </div>
          <span className="rounded-md bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold text-[#166534]">
            Siap Tinjau
          </span>
        </div>

        <div className="portal-surface flex items-center justify-between p-5">
          <div>
            <div className="text-xs font-semibold text-[#475569]">Total Direview</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[#0f172a]">
              {historyList.length} Batch
            </div>
          </div>
          <span className="rounded-md bg-[#f5f4ed] px-2.5 py-1 text-xs font-semibold text-[#475569]">
            {approvedHistoryCount} Disetujui
          </span>
        </div>
      </div>

      <div className="portal-surface flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode batch, makanan, atau mitra..."
            className="portal-input pl-10 pr-4 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'Semua' as const, label: `Semua (${antreanCount})` },
            { id: 'Menunggu' as const, label: `Menunggu (${menungguCount})` },
            { id: 'Mendesak' as const, label: `Prioritas (${mendesakCount})` },
          ].map((tab) => {
            const active = selectedFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedFilter(tab.id)}
                className={`min-h-11 rounded-lg border px-3.5 font-semibold transition-colors ${
                  active
                    ? 'border-[#15803d] bg-[#15803d] text-white'
                    : 'border-[#e6e4dd] bg-[#fcfbf8] text-[#475569] hover:border-[#cbc8bd] hover:text-[#0f172a]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-bold text-[#0f172a]">Daftar Antrean</span>
            <span className="text-[#475569]">
              {displayedQueue.length} dari {filteredQueue.length}
            </span>
          </div>

          <div className="space-y-3.5">
            {displayedQueue.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              return (
                <article
                  key={item.id}
                  className={`portal-surface motion-card p-4 sm:p-5 ${
                    isSelected ? 'border-[#15803d] ring-1 ring-[#15803d]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#f1efe8] pb-2.5">
                    <span
                      className={`font-mono text-xs font-bold ${
                        isSelected ? 'text-[#15803d]' : 'text-[#0f172a]'
                      }`}
                    >
                      {item.code}
                    </span>
                    <span
                      className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                        item.isRevision
                          ? 'bg-rose-50 text-rose-700'
                          : item.isUrgent
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-[#ecfdf3] text-[#166534]'
                      }`}
                    >
                      {item.timeRemaining}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 py-3">
                    <div className="size-16 shrink-0 overflow-hidden rounded-xl border border-[#e6e4dd] bg-[#f5f4ed]">
                      <DonationPhoto
                        src={item.image}
                        title={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-sm font-bold leading-tight text-[#0f172a]">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 truncate text-xs text-[#475569]">
                        {item.partner} · {item.distance}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
                        <span className="font-bold text-[#15803d]">{item.portionInfo}</span>
                        <span>·</span>
                        <span className={item.isRedPrice ? 'font-medium text-rose-700' : ''}>
                          {item.priceInfo}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#f1efe8] pt-2.5 text-xs">
                    <span className={`flex items-center gap-1.5 font-medium ${item.footerColor || 'text-[#475569]'}`}>
                      {item.status === 'sedang_ditinjau' && (
                        <span className="inline-block size-2 rounded-full bg-amber-700" aria-hidden="true" />
                      )}
                      <span>{item.footerStatus}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => selectForInspection(item)}
                      className={`rescue-action text-xs ${
                        isSelected ? 'rescue-action-primary' : 'rescue-action-secondary'
                      }`}
                    >
                      {isSelected ? 'Sedang Diperiksa' : item.actionBtnText}
                    </button>
                  </div>
                </article>
              );
            })}

            {displayedQueue.length < filteredQueue.length && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 4)}
                className="rescue-action rescue-action-secondary w-full text-xs"
              >
                Tampilkan lebih banyak antrean
              </button>
            )}

            {filteredQueue.length === 0 && (
              <div className="portal-surface p-8 text-center text-xs text-[#475569]">
                Tidak ada antrean donasi yang sesuai filter.
              </div>
            )}
          </div>
        </div>

        <aside className="col-span-12 lg:sticky lg:top-24 lg:col-span-5">
          {selectedItem ? (
            <div className="portal-surface space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-[#e6e4dd] pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#0f172a]">
                    {selectedItem.code}
                  </span>
                  <span className="size-2 rounded-full bg-[#15803d]" aria-hidden="true" />
                </div>
                <span className="text-xs text-[#475569]">Verifikator: {profile.name}</span>
              </div>

              <div className="relative h-44 overflow-hidden rounded-xl border border-[#e6e4dd] bg-[#f5f4ed]">
                <DonationPhoto
                  src={selectedItem.image}
                  title={selectedItem.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0f172a]">
                  {selectedItem.photoTime}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
                <div className="flex items-center gap-2.5">
                  <div className="grid size-7 place-items-center rounded-lg bg-[#15803d] text-xs font-bold text-white">
                    {selectedItem.partnerInitial}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#0f172a]">{selectedItem.partner}</div>
                    <div className="truncate text-[11px] text-[#475569]">{selectedItem.distance}</div>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-[#166534]">
                  {selectedItem.partnerTier}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Lokasi Penyedia &amp; Rute Inspeksi
                </div>
                <LocationMap
                  latitude={selectedItem.latitude}
                  longitude={selectedItem.longitude}
                  address={selectedItem.distance}
                  markerTitle={selectedItem.partner}
                  heightClass="h-48"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Batas Konsumsi
                  </div>
                  <div className="text-xs font-bold text-[#b45309]">
                    {selectedItem.consumptionDeadline}
                  </div>
                </div>

                <div className="space-y-1 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                    Keterangan
                  </div>
                  <div className="line-clamp-2 text-xs font-semibold text-[#0f172a]">
                    {selectedItem.storage}
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Checklist Kelayakan
                </div>

                <div className="space-y-2">
                  {checklistItems.map(({ key, label }) => {
                    const checked = selectedItem.checklist[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleChecklist(key)}
                        className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          checked
                            ? 'border-[#15803d] bg-[#ecfdf3]'
                            : 'border-[#e6e4dd] bg-[#fcfbf8] hover:bg-[#f5f4ed]'
                        }`}
                      >
                        <span className="text-xs font-semibold text-[#0f172a]">{label}</span>
                        <span
                          className={`flex size-5 shrink-0 items-center justify-center rounded-md ${
                            checked
                              ? 'bg-[#15803d] text-white'
                              : 'border border-[#cbd5e1] bg-white'
                          }`}
                        >
                          {checked && <Check className="size-3.5 stroke-[3]" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(true)}
                  className="rescue-action w-1/3 bg-rose-50 text-xs text-rose-700 border border-rose-200 hover:bg-rose-100"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={!isChecklistComplete}
                  className="rescue-action rescue-action-primary motion-action w-2/3 text-xs disabled:opacity-45"
                >
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  <span>Setujui dan terbitkan</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="portal-surface p-8 text-center text-xs text-[#475569]">
              Pilih salah satu item antrean untuk memulai inspeksi.
            </div>
          )}
        </aside>
      </div>

      <ModalShell
        open={Boolean(isRejectModalOpen && selectedItem)}
        onClose={() => {
          setIsRejectModalOpen(false);
          setRejectError(null);
        }}
        titleId="reject-batch-title"
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-600" aria-hidden="true" />
              <h3 id="reject-batch-title" className="font-heading text-base font-bold text-[#0f172a]">
                Tolak / Minta Revisi Batch
              </h3>
            </div>

            <p className="text-xs text-[#475569]">
              Tentukan alasan ketidaksesuaian kurasi untuk{' '}
              <strong>
                {selectedItem.code} ({selectedItem.title})
              </strong>
              .
            </p>

            <div className="space-y-1.5 text-xs">
              <span className="block font-semibold text-[#0f172a]">Pilih alasan:</span>
              {[
                'Kemasan Rusak',
                'Label Kadaluarsa',
                'Foto Buram / Label Tidak Terbaca',
                'Suhu Tidak Aman',
                'Lainnya',
              ].map((reason) => (
                <label
                  key={reason}
                  className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 hover:bg-[#f5f4ed]"
                >
                  <input
                    type="radio"
                    name="rejectReason"
                    value={reason}
                    checked={rejectReason === reason}
                    onChange={() => setRejectReason(reason)}
                    className="text-[#15803d] focus:ring-[#15803d]"
                  />
                  <span className="text-[#0f172a]">{reason}</span>
                </label>
              ))}
            </div>

            <div>
              <label
                htmlFor="admin-reject-notes"
                className="mb-1 block text-xs font-semibold text-[#0f172a]"
              >
                Catatan Verifikator (Wajib)
              </label>
              <textarea
                id="admin-reject-notes"
                rows={3}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Jelaskan detail ketidaksesuaian atau instruksi foto yang diperlukan mitra..."
                className="portal-input min-h-[84px] resize-none text-xs"
              />
            </div>

            {rejectError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                {rejectError}
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmRevision}
                className="rescue-action rescue-action-secondary flex-1 text-xs"
              >
                Minta Revisi Foto
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="rescue-action flex-1 bg-rose-700 text-xs text-white hover:bg-rose-800"
              >
                Tolak Permanen
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}

export default AdminVerifikasi;
