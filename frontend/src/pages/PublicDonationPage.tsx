import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { isAxiosError } from 'axios';
import { foodBatchService, type FoodBatch } from '../api/foodBatchService';
import { resolveStorageUrl } from '../api/axios';
import { getSession } from '../services/auth';
import { DonationPhoto } from '../components/ui/DonationPhoto';

export function PublicDonationPage() {
  const { id } = useParams();
  return <PublicDonation key={id} id={id} />;
}

function PublicDonation({ id }: { id?: string }) {
  const [result, setResult] = useState<FoodBatch | 'missing' | 'error' | null>(null);
  const session = getSession();

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    foodBatchService
      .getAvailableFood(id, controller.signal)
      .then((batch) => {
        if (!controller.signal.aborted) setResult(batch);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setResult(isAxiosError(error) && error.response?.status === 404 ? 'missing' : 'error');
      });
    return () => controller.abort();
  }, [id]);

  return (
    <main className="mx-auto min-h-[55vh] max-w-6xl px-5 py-10 sm:px-8 sm:py-16">
      <Link to="/#katalog" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#15803d] hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>Kembali ke katalog</span>
      </Link>

      {result === null ? (
        <p role="status" className="text-sm text-[#475569]">
          Memuat donasi...
        </p>
      ) : result === 'missing' || result === 'error' ? (
        <div className="rounded-xl border border-[#e6e4dd] bg-white p-6">
          <h1 className="font-heading text-2xl font-bold text-[#0f172a]">
            {result === 'missing' ? 'Donasi tidak tersedia' : 'Gagal memuat donasi'}
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            {result === 'missing'
              ? 'Batch makanan ini mungkin sudah diklaim atau melewati batas pengambilan.'
              : 'Periksa koneksi ke server API lalu muat ulang halaman.'}
          </p>
        </div>
      ) : (
        <article className="motion-enter grid items-start gap-8 md:grid-cols-2 md:gap-12">
          <div className="overflow-hidden rounded-2xl border border-[#e6e4dd] bg-[#f5f4ed]">
            <DonationPhoto
              src={
                result.foto_makanan
                  ? resolveStorageUrl(result.foto_url || result.foto_makanan)
                  : undefined
              }
              title={result.nama}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-[#166534]">
              {result.kategori === 'makanan_matang' ? 'Makanan matang' : 'Bahan mentah'} ·{' '}
              {Number(result.berat).toLocaleString('id-ID')} kg
            </p>
            <h1 className="font-heading mb-4 text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
              {result.nama}
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-[#475569] sm:text-base">
              {result.description}
            </p>
            <dl className="mb-6 space-y-3 border-t border-[#e6e4dd] pt-4 text-sm">
              {result.penyedia && (
                <div>
                  <dt className="font-semibold text-[#0f172a]">Lokasi pengambilan</dt>
                  <dd className="text-[#475569]">
                    {result.penyedia.name} · {result.penyedia.address}
                  </dd>
                </div>
              )}
              <div>
                <dt className="font-semibold text-[#0f172a]">Batas pengambilan</dt>
                <dd className="text-[#475569]">
                  {new Date(result.pickup_deadline).toLocaleString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZoneName: 'short',
                  })}
                </dd>
              </div>
            </dl>

            {(!session || session.role === 'pengelola') && (
              <Link
                to={`/pengelola/surplus/${result.id}`}
                className="rescue-action rescue-action-primary motion-action"
              >
                {session ? 'Ajukan klaim' : 'Masuk untuk mengklaim'}
              </Link>
            )}
          </div>
        </article>
      )}
    </main>
  );
}
