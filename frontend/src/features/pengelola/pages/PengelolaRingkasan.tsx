import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Clock,
  CheckCircle2,
  ArrowRight,
  Headphones,
  ShieldCheck,
  PackageOpen,
  Scale,
} from 'lucide-react';
import { usePengelola, SurplusItem } from '../PengelolaContext';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';

export function PengelolaRingkasan() {
  const navigate = useNavigate();
  const {
    surplusList,
    loadingSurplus,
    selectedCartItem,
    setSelectedCartItem,
    createClaim,
    claimsList,
    setIsChatModalOpen,
  } = usePengelola();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [claimNotes, setClaimNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  const categoryCounts = useMemo(() => {
    const cooked = surplusList.filter((item) => item.category === 'Makanan Matang').length;
    const raw = surplusList.filter((item) => item.category === 'Bahan Mentah').length;
    return {
      all: surplusList.length,
      cooked,
      raw,
    };
  }, [surplusList]);

  const filteredSurplus = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return surplusList.filter((item) => {
      const matchSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.provider.toLowerCase().includes(query) ||
        item.area.toLowerCase().includes(query);

      const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;

      return matchSearch && matchCat;
    });
  }, [surplusList, searchQuery, selectedCategory]);

  const handleSelectBatch = (item: SurplusItem) => {
    setSelectedCartItem({ surplus: item });
    setClaimError(null);
  };

  const handleConfirmClaim = async () => {
    if (!selectedCartItem || submitting) return;
    setClaimError(null);
    setSubmitting(true);
    const res = await createClaim(selectedCartItem.surplus, claimNotes.trim() || undefined);
    setSubmitting(false);
    if (res.success) {
      setClaimNotes('');
      navigate('/pengelola/klaim');
    } else if (res.message) {
      setClaimError(res.message);
    }
  };

  const activeClaimsCount = claimsList.filter(
    (c) => c.status === 'siap-ambil' || c.status === 'pending'
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e6e4dd] pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-extrabold tracking-tight text-[#0f172a]">
            Surplus Pangan Tersedia
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Pilih batch pangan layak konsumsi yang telah lolos kurasi admin untuk disalurkan oleh posko Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/pengelola/klaim')}
          className="rescue-action rescue-action-secondary motion-action self-start text-xs sm:self-auto"
        >
          <span>Klaim Aktif ({activeClaimsCount})</span>
          <ArrowRight className="size-4 text-[#15803d]" aria-hidden="true" />
        </button>
      </div>

      <div className="portal-surface flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pangan, mitra penyedia, atau area..."
            className="portal-input pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'Semua', label: `Semua (${categoryCounts.all})` },
            { id: 'Makanan Matang', label: `Makanan Matang (${categoryCounts.cooked})` },
            { id: 'Bahan Mentah', label: `Bahan Mentah (${categoryCounts.raw})` },
          ].map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-11 rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#15803d] bg-[#15803d] text-white'
                    : 'border-[#e6e4dd] bg-[#fcfbf8] text-[#475569] hover:border-[#cbc8bd] hover:text-[#0f172a]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-12 items-start gap-6">
        <div className="col-span-12 lg:col-span-8">
          {loadingSurplus ? (
            <div className="portal-surface p-10 text-center text-sm text-[#475569]">
              Memuat daftar surplus pangan...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {filteredSurplus.map((item) => {
                const isSelected = selectedCartItem?.surplus.id === item.id;
                return (
                  <article
                    key={item.id}
                    className={`portal-surface motion-card flex flex-col overflow-hidden ${
                      isSelected ? 'border-[#15803d] ring-1 ring-[#15803d]' : ''
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f5f4ed]">
                      <DonationPhoto
                        src={item.image}
                        title={item.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#166534]">
                        {item.storage}
                      </span>
                      <span className="absolute right-3 bottom-3 rounded-md bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
                        {item.totalWeight}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-heading line-clamp-1 text-base font-bold text-[#0f172a]">
                          {item.title}
                        </h2>
                        <span className="shrink-0 font-mono text-[11px] font-semibold text-[#64748b]">
                          {item.batchId}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#475569]">
                        <MapPin className="size-3.5 shrink-0 text-[#64748b]" aria-hidden="true" />
                        <span className="truncate font-medium text-[#0f172a]">{item.provider}</span>
                        <span>·</span>
                        <span className="truncate">{item.area}</span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[#e6e4dd] bg-[#fcfbf8] p-2.5 text-xs">
                        <div>
                          <span className="block text-[11px] text-[#64748b]">Batas Ambil</span>
                          <span className="mt-0.5 flex items-center gap-1 font-semibold text-[#0f172a]">
                            <Clock className="size-3 text-[#b45309]" aria-hidden="true" />
                            <span className="truncate">{item.deadline}</span>
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-[#64748b]">Sumber</span>
                          <span className="mt-0.5 block truncate font-semibold text-[#0f172a]">
                            {item.cookTime}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/pengelola/surplus/${item.id}`)}
                          className="rescue-action rescue-action-secondary flex-1 text-xs"
                        >
                          Rincian
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectBatch(item)}
                          className={`rescue-action motion-action flex-1 text-xs ${
                            isSelected ? 'bg-[#14532d] text-white' : 'rescue-action-primary'
                          }`}
                        >
                          {isSelected ? 'Terpilih' : 'Pilih Batch'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              {filteredSurplus.length === 0 && (
                <div className="portal-surface col-span-full p-12 text-center">
                  <PackageOpen className="mx-auto mb-3 size-9 text-[#94a3b8]" aria-hidden="true" />
                  <h2 className="font-heading text-base font-bold text-[#0f172a]">
                    Belum ada surplus yang cocok
                  </h2>
                  <p className="mt-1 text-xs text-[#475569]">
                    Ubah kata kunci pencarian atau pilih kategori lain untuk melihat batch yang tersedia.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="col-span-12 space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <section className="portal-surface space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-[#e6e4dd] pb-3">
              <h2 className="font-heading text-sm font-bold text-[#0f172a]">
                Konfirmasi Klaim Terpilih
              </h2>
              <span className="rounded-md bg-[#ecfdf3] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                {selectedCartItem ? '1 Batch' : 'Kosong'}
              </span>
            </div>

            {selectedCartItem ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#15803d]">
                      {selectedCartItem.surplus.batchId}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedCartItem(null)}
                      className="text-xs font-semibold text-[#64748b] hover:text-rose-700"
                    >
                      Hapus
                    </button>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-[#0f172a]">
                    {selectedCartItem.surplus.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    {selectedCartItem.surplus.provider}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-3 border-t border-[#e6e4dd] pt-2.5 text-xs text-[#475569]">
                    <span className="flex items-center gap-1 font-semibold text-[#0f172a]">
                      <Scale className="size-3.5 text-[#15803d]" aria-hidden="true" />
                      {selectedCartItem.surplus.totalWeight}
                    </span>
                    <span>{selectedCartItem.surplus.storage}</span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ringkasan-claim-note"
                    className="mb-1.5 block text-xs font-semibold text-[#0f172a]"
                  >
                    Catatan Penjemputan (Opsional)
                  </label>
                  <textarea
                    id="ringkasan-claim-note"
                    rows={2}
                    value={claimNotes}
                    onChange={(e) => setClaimNotes(e.target.value)}
                    placeholder="Contoh: Tim posko menjemput pukul 17.00..."
                    className="portal-input min-h-[72px] resize-none text-xs"
                  />
                </div>

                {claimError && (
                  <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {claimError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleConfirmClaim}
                  disabled={submitting}
                  className="rescue-action rescue-action-primary motion-action w-full text-xs disabled:opacity-50"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  <span>{submitting ? 'Memproses...' : 'Ajukan Klaim Batch'}</span>
                </button>
              </div>
            ) : (
              <div className="py-4 text-center">
                <p className="text-xs leading-relaxed text-[#475569]">
                  Pilih salah satu batch dari daftar di sebelah kiri untuk langsung mengajukan klaim penjemputan.
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e6e4dd] bg-[#f5f4ed] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-[#15803d] border border-[#e6e4dd]">
                  <Headphones className="size-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[#0f172a]">Butuh bantuan?</h3>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    Gunakan Asisten FoodRescue untuk cek stok atau ajukan klaim cepat.
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsChatModalOpen(true)}
              className="rescue-action rescue-action-secondary motion-action mt-3.5 w-full text-xs"
            >
              Buka Asisten FoodRescue
            </button>
          </section>

          <div className="portal-surface flex items-center gap-2.5 p-3.5 text-xs text-[#475569]">
            <ShieldCheck className="size-4 shrink-0 text-[#15803d]" aria-hidden="true" />
            <span>Seluruh batch di atas telah disetujui Admin Verifikator.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PengelolaRingkasan;
