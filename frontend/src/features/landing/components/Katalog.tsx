import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Store, Search, ArrowRight } from 'lucide-react';
import { foodBatchService, type FoodBatch, type FoodCategory } from '../../../api/foodBatchService';
import { resolveStorageUrl } from '../../../api/axios';
import { DonationPhoto } from '../../../components/ui/DonationPhoto';
import { ScrollReveal } from '../../../components/ui/ScrollReveal';

const categories = [
  { value: '', label: 'Semua' },
  { value: 'makanan_matang', label: 'Makanan matang' },
  { value: 'bahan_mentah', label: 'Bahan mentah' },
] as const;

export function Katalog() {
  const [items, setItems] = useState<FoodBatch[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState<FoodCategory | ''>('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    foodBatchService
      .getAvailableFoods()
      .then((batches) => {
        if (active) setItems(batches);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const query = searchQuery.trim().toLowerCase();
  const filteredItems = (items ?? []).filter(
    (item) =>
      (!category || item.kategori === category) &&
      [item.nama, item.penyedia?.name, item.penyedia?.address].some((value) =>
        value?.toLowerCase().includes(query)
      )
  );

  return (
    <section id="katalog" className="border-t border-[#e6e4dd] bg-[#fcfbf8] pt-16 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mb-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 className="font-heading mb-2 text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
              Katalog donasi
            </h2>
            <p className="text-sm text-[#475569] sm:text-base">
              Cek berat dan batas pengambilan sebelum memilih donasi.
            </p>
          </div>
        </ScrollReveal>

        <div className="mb-8 flex flex-col justify-between gap-3 rounded-2xl border border-[#e6e4dd] bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {categories.map(({ value, label }) => {
              const isActive = category === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  aria-pressed={isActive}
                  className={`motion-action min-h-11 whitespace-nowrap rounded-xl px-4 text-xs font-semibold ${
                    isActive
                      ? 'bg-[#15803d] font-bold text-white'
                      : 'border border-[#e6e4dd] bg-[#fcfbf8] text-[#475569] hover:border-[#cbc8bd] hover:text-[#0f172a]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full shrink-0 sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748b]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari makanan atau penyedia"
              placeholder="Cari makanan atau penyedia"
              className="portal-input pl-10 pr-4 text-xs"
            />
          </div>
        </div>

        {failed ? (
          <div className="py-10 text-center">
            <p role="alert" className="text-sm text-[#0f172a]">
              Katalog gagal dimuat.
            </p>
            <button
              type="button"
              className="mt-3 min-h-11 font-semibold text-[#15803d] underline"
              onClick={() => {
                setFailed(false);
                setAttempt((value) => value + 1);
              }}
            >
              Coba lagi
            </button>
          </div>
        ) : items === null ? (
          <div role="status" aria-label="Memuat donasi" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="portal-surface flex flex-col gap-3 p-3.5">
                <div className="motion-skeleton aspect-[16/10] w-full rounded-xl" />
                <div className="motion-skeleton h-4 w-3/4 rounded-md" />
                <div className="motion-skeleton h-3 w-1/2 rounded-md" />
                <div className="motion-skeleton h-9 w-full rounded-xl" />
                <div className="motion-skeleton h-11 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#e6e4dd] bg-white p-12 text-center">
            <p className="mb-1 text-sm font-semibold text-[#0f172a]">
              {items.length ? 'Donasi tidak ditemukan' : 'Belum ada donasi tersedia'}
            </p>
            {items.length > 0 && (
              <p className="text-xs text-[#475569]">Coba kata kunci lain atau ubah filter.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredItems.map((item, idx) => (
              <article
                key={item.id}
                style={{ animationDelay: `${Math.min(idx * 50, 250)}ms` }}
                className="portal-surface motion-enter motion-card group flex flex-col justify-between p-3.5"
              >
                <div>
                  <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-[#f5f4ed]">
                    <DonationPhoto
                      src={resolveStorageUrl(item.foto_url || item.foto_makanan)}
                      title={item.nama}
                      className="motion-media-zoom h-full w-full object-cover"
                    />

                    <div className="absolute top-2.5 left-2.5 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0f172a]">
                      {item.kategori === 'makanan_matang' ? 'Makanan matang' : 'Bahan mentah'}
                    </div>

                    <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-[#0f172a] px-2 py-1 text-[11px] font-semibold text-white">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <time dateTime={item.pickup_deadline}>
                        {new Date(item.pickup_deadline).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                  </div>

                  <h3 className="font-heading mb-1 truncate text-sm font-bold tracking-tight text-[#0f172a] sm:text-base">
                    {item.nama}
                  </h3>

                  <div className="mb-3 flex items-center gap-1.5 truncate text-xs text-[#475569]">
                    <Store className="size-3.5 shrink-0 text-[#64748b]" aria-hidden="true" />
                    <span className="truncate">{item.penyedia?.name ?? 'Penyedia'}</span>
                  </div>

                  <div className="mb-3 flex items-center justify-between rounded-xl border border-[#e6e4dd] bg-[#fcfbf8] px-3 py-2 text-xs">
                    <span className="text-[11px] text-[#475569]">Berat</span>
                    <span className="text-xs font-bold text-[#15803d]">
                      {Number(item.berat).toLocaleString('id-ID')} kg
                    </span>
                  </div>
                </div>

                <Link
                  to={`/katalog/${item.id}`}
                  className="rescue-action motion-action w-full bg-[#0f172a] text-xs text-white hover:bg-slate-800"
                >
                  <span>Lihat detail</span>
                  <ArrowRight className="motion-arrow size-3.5" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Katalog;
