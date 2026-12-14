import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center bg-[#fcfbf8] px-6 py-24 text-center">
      <p className="font-mono text-sm font-bold tracking-widest text-[#15803d]">404</p>
      <h1 className="font-heading mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#475569]">
        Periksa kembali alamat halaman yang Anda tuju atau kembali ke beranda FoodRescue.
      </p>
      <Link to="/" className="rescue-action rescue-action-primary motion-action mt-8">
        Kembali ke beranda
      </Link>
    </main>
  );
}

export default NotFoundPage;
