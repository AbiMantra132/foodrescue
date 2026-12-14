import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './hero.css';

export function Hero() {
  return (
    <section className="overflow-hidden bg-white py-12 sm:py-18 lg:py-24">
      <div className="mx-auto grid max-w-[100rem] items-center gap-10 px-[clamp(1.25rem,5vw,5rem)] lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          <h1 className="motion-enter font-['Plus_Jakarta_Sans',sans-serif] text-[clamp(2.5rem,5.2vw,5.25rem)] leading-[1.08] font-extrabold tracking-tight text-[#0F172A]">
            Salurkan surplus <span className="hero-accent inline-block text-[#15803D]">pangan.</span>
          </h1>
          <p className="motion-enter motion-delay mt-5 max-w-[39ch] text-base text-[#334155] sm:text-lg">
            FoodRescue menghubungkan penyedia makanan dengan lembaga pengelola.
          </p>
          <div className="motion-enter motion-delay-2 mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              href="#katalog"
              className="motion-action group inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#15803D] px-5 text-sm font-bold text-white hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#15803D]"
            >
              <span>Lihat donasi</span>
              <ArrowRight className="motion-arrow size-4" aria-hidden="true" />
            </a>
            <Link
              to="/register/penyedia"
              className="hero-link inline-flex min-h-11 items-center text-sm font-bold text-[#15803D] underline underline-offset-4 hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#15803D]"
            >
              Daftar sebagai penyedia
            </Link>
          </div>
        </div>
        <div className="hero-photo group relative isolate overflow-hidden rounded-[2rem] bg-[#15803D] pt-3 pr-3 sm:pt-5 sm:pr-5">
          <div className="overflow-hidden rounded-[1.5rem]">
            <img
              src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80"
              alt="Aneka roti di atas meja"
              fetchPriority="high"
              className="motion-media-zoom block aspect-[5/4] w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
