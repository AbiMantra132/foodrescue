import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  PlusCircle,
  Search,
  Calendar,
  AlertTriangle,
  Camera,
  FileText,
  Eye,
  Info,
  CheckSquare,
  MessageSquare,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { usePengelola, ClaimItem } from '../PengelolaContext';
import { ModalShell } from '../../../components/ui/ModalShell';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';

export function PengelolaKlaim() {
  const navigate = useNavigate();
  const {
    claimsList,
    cancelClaim,
    completeClaim,
    setIsChatModalOpen,
    setIsHotlineModalOpen,
  } = usePengelola();

  const [selectedFilter, setSelectedFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyToday, setOnlyToday] = useState(false);

  const [pickupClaim, setPickupClaim] = useState<ClaimItem | null>(null);
  const [activeDetailModal, setActiveDetailModal] = useState<ClaimItem | null>(null);
  const [activeCancelModal, setActiveCancelModal] = useState<ClaimItem | null>(null);
  const [isHigieneModalOpen, setIsHigieneModalOpen] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);

  const filteredClaims = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return claimsList.filter((claim) => {
      const matchSearch =
        !q ||
        claim.id.toLowerCase().includes(q) ||
        claim.title.toLowerCase().includes(q) ||
        claim.provider.toLowerCase().includes(q) ||
        claim.batchId.toLowerCase().includes(q);

      const matchStatus = selectedFilter === 'Semua' || claim.status === selectedFilter;
      const matchDate = !onlyToday || claim.isToday;

      return matchSearch && matchStatus && matchDate;
    });
  }, [claimsList, searchQuery, selectedFilter, onlyToday]);

  const counts = useMemo(() => {
    const selesaiItems = claimsList.filter((c) => c.status === 'selesai');
    const totalCompletedKg = selesaiItems.reduce((sum, item) => sum + (Number(item.portion) || 0), 0);
    return {
      all: claimsList.length,
      siapAmbil: claimsList.filter((c) => c.status === 'siap-ambil').length,
      pending: claimsList.filter((c) => c.status === 'pending').length,
      selesai: selesaiItems.length,
      dibatalkan: claimsList.filter((c) => c.status === 'dibatalkan').length,
      totalCompletedKg: Math.round(totalCompletedKg * 10) / 10,
    };
  }, [claimsList]);

  const handleDownloadLog = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'ID,Batch,Judul,Mitra,Berat (kg),Status\n' +
      claimsList
        .map(
          (c) =>
            `"${c.id}","${c.batchId}","${c.title}","${c.provider}","${c.portion}","${c.statusLabel}"`
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `log_klaim_surplus_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const confirmCancelClaim = async () => {
    if (!activeCancelModal) return;
    await cancelClaim(activeCancelModal.id);
    setActiveCancelModal(null);
  };

  const handleSelectProofFile = (file: File | null) => {
    setProofError(null);
    if (!file) {
      setProofFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setProofFile(null);
      setProofError('Format foto harus JPG atau PNG.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProofFile(null);
      setProofError('Ukuran foto maksimal 2 MB.');
      return;
    }
    setProofFile(file);
  };

  const handleCompleteWithProof = async () => {
    if (!pickupClaim || !proofFile || isCompleting) return;
    setIsCompleting(true);
    const res = await completeClaim(pickupClaim.id, proofFile);
    setIsCompleting(false);
    if (res.success) {
      setProofFile(null);
      setProofError(null);
      setPickupClaim(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Klaim Surplus Saya
          </h1>
          <span className="rounded-md bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold text-[#166534]">
            {claimsList.length} Total Klaim
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadLog}
            className="rescue-action rescue-action-secondary motion-action text-xs"
          >
            <Download className="size-4 text-[#475569]" aria-hidden="true" />
            <span>Unduh Log CSV</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/pengelola/ringkasan')}
            className="rescue-action rescue-action-primary motion-action text-xs"
          >
            <PlusCircle className="size-4" aria-hidden="true" />
            <span>Cari Surplus</span>
          </button>
        </div>
      </div>

      <div className="portal-surface flex flex-col justify-between gap-4 p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { id: 'Semua', label: `Semua (${counts.all})`, dot: '' },
            { id: 'siap-ambil', label: `Siap Diambil (${counts.siapAmbil})`, dot: 'bg-[#15803d]' },
            { id: 'pending', label: `Pending (${counts.pending})`, dot: 'bg-[#b45309]' },
            { id: 'selesai', label: `Selesai (${counts.selesai})`, dot: 'bg-[#0f766e]' },
            { id: 'dibatalkan', label: `Dibatalkan (${counts.dibatalkan})`, dot: 'bg-rose-600' },
          ].map((tab) => {
            const active = selectedFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedFilter(tab.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#15803d] bg-[#15803d] text-white'
                    : 'border-[#e6e4dd] bg-[#fcfbf8] text-[#475569] hover:border-[#cbc8bd] hover:text-[#0f172a]'
                }`}
              >
                {tab.dot && (
                  <span
                    className={`size-2 rounded-full ${active ? 'bg-white' : tab.dot}`}
                    aria-hidden="true"
                  />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID klaim atau mitra..."
              className="portal-input pl-9 pr-3 text-xs sm:w-56"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyToday(!onlyToday)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
              onlyToday
                ? 'border-[#15803d] bg-[#ecfdf3] text-[#166534]'
                : 'border-[#e6e4dd] bg-white text-[#475569] hover:bg-[#f5f4ed]'
            }`}
          >
            <Calendar className="size-4" aria-hidden="true" />
            <span>Hari Ini</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 space-y-4 lg:col-span-8">
          {filteredClaims.map((claim) => {
            let borderStripColor = 'border-l-[#15803d]';
            let badgeStyle = 'bg-[#ecfdf3] text-[#166534]';

            if (claim.status === 'pending') {
              borderStripColor = 'border-l-[#d97706]';
              badgeStyle = 'bg-amber-50 text-amber-800';
            } else if (claim.status === 'selesai') {
              borderStripColor = 'border-l-[#0f766e]';
              badgeStyle = 'bg-teal-50 text-teal-800';
            } else if (claim.status === 'dibatalkan') {
              borderStripColor = 'border-l-rose-600';
              badgeStyle = 'bg-rose-50 text-rose-700';
            }

            return (
              <article
                key={claim.id}
                className={`portal-surface motion-card border-l-4 ${borderStripColor} overflow-hidden p-4 sm:p-5`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1efe8] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#f5f4ed] px-2 py-0.5 font-mono text-xs font-bold text-[#0f172a]">
                      #{claim.id}
                    </span>
                    <span className="text-xs text-[#64748b]">Batch {claim.batchId}</span>
                    {claim.timeAgo && (
                      <span className="text-xs text-[#64748b]">· {claim.timeAgo}</span>
                    )}
                  </div>

                  <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${badgeStyle}`}>
                    {claim.statusLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-[#e6e4dd] bg-[#f5f4ed]">
                      <DonationPhoto
                        src={claim.image}
                        title={claim.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-[#0f172a]">{claim.title}</h2>
                      <p className="mt-0.5 truncate text-xs text-[#475569]">{claim.provider}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                        <span className="font-bold text-[#15803d]">{claim.portion} kg</span>
                        {claim.deadline && <span>· Batas: {claim.deadline}</span>}
                        {claim.temperature && <span>· {claim.temperature}</span>}
                      </div>
                    </div>
                  </div>

                  {claim.receivedTime && (
                    <div className="shrink-0 text-right text-xs text-[#64748b]">
                      {claim.receivedTime}
                    </div>
                  )}
                </div>

                {claim.reason && (
                  <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                    <Info className="size-4 shrink-0" aria-hidden="true" />
                    <span>{claim.reason}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f1efe8] pt-3">
                  <div className="text-xs text-[#475569]">
                    {claim.pickupPoint && (
                      <span className="font-medium text-[#166534]">{claim.pickupPoint}</span>
                    )}
                    {claim.note && <span className="ml-2 italic text-[#64748b]">{claim.note}</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {claim.status === 'siap-ambil' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveCancelModal(claim)}
                          className="min-h-11 px-3 text-xs font-semibold text-rose-700 hover:underline"
                        >
                          Batalkan
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDetailModal(claim)}
                          className="rescue-action rescue-action-secondary px-3 text-xs"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProofFile(null);
                            setPickupClaim(claim);
                          }}
                          className="rescue-action rescue-action-primary motion-action px-3.5 text-xs"
                        >
                          <Camera className="size-3.5" aria-hidden="true" />
                          <span>Selesaikan</span>
                        </button>
                      </>
                    )}

                    {claim.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setActiveCancelModal(claim)}
                          className="min-h-11 px-3 text-xs font-semibold text-rose-700 hover:underline"
                        >
                          Batalkan
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveDetailModal(claim)}
                          className="rescue-action rescue-action-secondary px-3 text-xs"
                        >
                          Detail
                        </button>
                      </>
                    )}

                    {claim.status === 'selesai' && (
                      <button
                        type="button"
                        onClick={() => setActiveDetailModal(claim)}
                        className="rescue-action rescue-action-secondary px-3 text-xs"
                      >
                        <Eye className="size-3.5 text-[#475569]" aria-hidden="true" />
                        <span>Bukti Terima</span>
                      </button>
                    )}

                    {claim.status === 'dibatalkan' && (
                      <button
                        type="button"
                        onClick={() => setActiveDetailModal(claim)}
                        className="rescue-action rescue-action-secondary px-3 text-xs"
                      >
                        Rincian
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {filteredClaims.length === 0 && (
            <div className="portal-surface p-12 text-center">
              <FileText className="mx-auto mb-2 size-9 text-[#94a3b8]" aria-hidden="true" />
              <h2 className="font-heading text-base font-bold text-[#0f172a]">
                Tidak ada riwayat klaim
              </h2>
              <p className="mt-1 text-xs text-[#475569]">
                Tidak ada klaim yang cocok dengan filter atau kata kunci saat ini.
              </p>
            </div>
          )}
        </div>

        <aside className="col-span-12 space-y-4 lg:col-span-4">
          <section className="portal-surface space-y-4 p-5">
            <div className="flex items-center gap-2.5">
              <div className="grid size-8 place-items-center rounded-lg bg-[#ecfdf3] text-[#15803d]">
                <CheckSquare className="size-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-sm font-bold text-[#0f172a]">
                  Prosedur Penjemputan
                </h2>
                <p className="text-[11px] text-[#64748b]">3 langkah serah terima di lokasi mitra</p>
              </div>
            </div>

            <ol className="space-y-3 text-xs text-[#0f172a]">
              <li className="flex items-start gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f5f4ed] font-bold text-[#15803d]">
                  1
                </span>
                <span className="pt-0.5 leading-snug">Tunjukkan ID Klaim kepada staf dapur mitra.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f5f4ed] font-bold text-[#15803d]">
                  2
                </span>
                <span className="pt-0.5 leading-snug">Periksa segel kemasan dan kesesuaian berat.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f5f4ed] font-bold text-[#15803d]">
                  3
                </span>
                <span className="pt-0.5 leading-snug">Unggah foto bukti penerimaan di portal ini.</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setIsHigieneModalOpen(true)}
              className="rescue-action rescue-action-secondary w-full text-xs"
            >
              <FileText className="size-3.5 text-[#475569]" aria-hidden="true" />
              <span>Panduan Higiene</span>
            </button>
          </section>

          <section className="portal-surface space-y-3 p-5">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
              Ringkasan Klaim Tercatat
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
                <span className="text-[11px] text-[#64748b]">Total Selesai</span>
                <p className="mt-1 font-heading text-xl font-extrabold text-[#15803d]">
                  {counts.selesai}
                </p>
              </div>
              <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
                <span className="text-[11px] text-[#64748b]">Berat Diterima</span>
                <p className="mt-1 font-heading text-xl font-extrabold text-[#0f172a]">
                  {counts.totalCompletedKg} kg
                </p>
              </div>
            </div>
            <p className="text-[11px] text-[#475569]">
              Dihitung langsung dari riwayat klaim berstatus selesai diterima pada akun Anda.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl border border-[#e6e4dd] bg-[#f5f4ed] p-5">
            <div className="flex items-center gap-2">
              <Phone className="size-4 text-[#15803d]" aria-hidden="true" />
              <h2 className="text-xs font-bold text-[#0f172a]">Bantuan</h2>
            </div>
            <p className="text-xs text-[#475569]">
              Kendala keterlambatan penjemputan atau pertanyaan tentang batch?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsChatModalOpen(true)}
                className="rescue-action rescue-action-secondary text-xs"
              >
                <MessageSquare className="size-3.5 text-[#15803d]" aria-hidden="true" />
                <span>Asisten</span>
              </button>
              <button
                type="button"
                onClick={() => setIsHotlineModalOpen(true)}
                className="rescue-action rescue-action-secondary text-xs"
              >
                <Phone className="size-3.5 text-[#15803d]" aria-hidden="true" />
                <span>Kontak</span>
              </button>
            </div>
          </section>
        </aside>
      </div>

      <ModalShell
        open={Boolean(pickupClaim)}
        onClose={() => setPickupClaim(null)}
        titleId="pickup-proof-title"
        maxWidthClass="max-w-sm"
      >
        {pickupClaim && (
          <div className="space-y-4">
            <div>
              <h3 id="pickup-proof-title" className="font-heading text-base font-bold text-[#0f172a]">
                Unggah Bukti Penerimaan
              </h3>
              <p className="mt-1 text-xs text-[#475569]">
                Unggah foto serah terima bersama {pickupClaim.provider} untuk menyelesaikan klaim.
              </p>
            </div>

            <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                ID Klaim
              </div>
              <div className="mt-0.5 font-mono text-base font-extrabold text-[#15803d]">
                #{pickupClaim.id}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0f172a]">
                {pickupClaim.title} ({pickupClaim.portion} kg)
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pickup-proof" className="block text-xs font-semibold text-[#0f172a]">
                Bukti Foto Penerimaan (JPG/PNG, maks 2 MB)
              </label>
              <input
                type="file"
                id="pickup-proof"
                accept="image/jpeg,image/png,image/jpg"
                onChange={(e) => handleSelectProofFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#ecfdf3] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#15803d]"
              />
              {proofError && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {proofError}
                </p>
              )}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPickupClaim(null)}
                className="rescue-action rescue-action-secondary flex-1 text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleCompleteWithProof}
                disabled={!proofFile || isCompleting}
                className="rescue-action rescue-action-primary motion-action flex-1 text-xs disabled:opacity-45"
              >
                {isCompleting ? 'Mengunggah...' : 'Konfirmasi Selesai'}
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={Boolean(activeDetailModal)}
        onClose={() => setActiveDetailModal(null)}
        titleId="claim-detail-title"
      >
        {activeDetailModal && (
          <div className="space-y-4">
            <h3 id="claim-detail-title" className="font-heading text-base font-bold text-[#0f172a]">
              Detail dan bukti klaim
            </h3>

            <div className="space-y-2 rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748b]">ID Klaim</span>
                <span className="font-mono font-bold text-[#0f172a]">#{activeDetailModal.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Batch</span>
                <span className="font-mono text-[#0f172a]">{activeDetailModal.batchId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Makanan</span>
                <span className="font-bold text-[#0f172a]">{activeDetailModal.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Mitra Penyedia</span>
                <span className="font-semibold text-[#0f172a]">{activeDetailModal.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Berat Batch</span>
                <span className="font-bold text-[#15803d]">{activeDetailModal.portion} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Status</span>
                <span className="font-bold text-[#0f172a]">{activeDetailModal.statusLabel}</span>
              </div>
            </div>

            {activeDetailModal.proofUrl && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#0f172a]">Bukti Foto Penerimaan</div>
                <img
                  src={activeDetailModal.proofUrl}
                  alt="Bukti Penerimaan"
                  className="h-44 w-full rounded-xl border border-[#e6e4dd] object-cover"
                />
              </div>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-[#e6e4dd] bg-[#f5f4ed] p-3 text-xs text-[#475569]">
              <ShieldCheck className="size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
              <span>Data klaim dan riwayat status tercatat pada sistem FoodRescue.</span>
            </div>

            <button
              type="button"
              onClick={() => setActiveDetailModal(null)}
              className="rescue-action rescue-action-primary w-full text-xs"
            >
              Tutup
            </button>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={Boolean(activeCancelModal)}
        onClose={() => setActiveCancelModal(null)}
        titleId="cancel-claim-title"
        maxWidthClass="max-w-sm"
      >
        {activeCancelModal && (
          <div className="space-y-4 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-rose-50 text-rose-700">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <div>
              <h3 id="cancel-claim-title" className="font-heading text-base font-bold text-[#0f172a]">
                Batalkan klaim ini?
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                Apakah Anda yakin ingin membatalkan klaim untuk <strong>{activeCancelModal.title}</strong>? Batch akan kembali tersedia di katalog.
              </p>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setActiveCancelModal(null)}
                className="rescue-action rescue-action-secondary flex-1 text-xs"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={confirmCancelClaim}
                className="rescue-action flex-1 bg-rose-700 text-xs text-white hover:bg-rose-800"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={isHigieneModalOpen}
        onClose={() => setIsHigieneModalOpen(false)}
        titleId="higiene-sop-title"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <h3 id="higiene-sop-title" className="font-heading text-base font-bold text-[#0f172a]">
            Panduan Higiene & Penjemputan
          </h3>
          <div className="max-h-80 space-y-2.5 overflow-y-auto text-xs text-[#475569]">
            <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
              <h4 className="mb-1 font-bold text-[#0f172a]">1. Pemeriksaan Wadah & Segel</h4>
              <p>Pastikan wadah pangan tertutup rapat dan kemasan tetap utuh selama pengangkutan.</p>
            </div>
            <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
              <h4 className="mb-1 font-bold text-[#0f172a]">2. Penyaluran Tepat Waktu</h4>
              <p>Segera salurkan makanan matang sebelum melewati batas waktu konsumsi yang tercatat.</p>
            </div>
            <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3">
              <h4 className="mb-1 font-bold text-[#0f172a]">3. Dokumentasi Serah Terima</h4>
              <p>Ambil foto bukti penerimaan yang jelas saat barang diterima untuk menyelesaikan status klaim.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsHigieneModalOpen(false)}
            className="rescue-action rescue-action-primary w-full text-xs"
          >
            Tutup
          </button>
        </div>
      </ModalShell>
    </div>
  );
}

export default PengelolaKlaim;
