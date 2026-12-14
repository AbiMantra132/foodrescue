import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, Shield } from 'lucide-react';
import { ScrollReveal } from '../../../components/ui/ScrollReveal';

export function KomitmenHigienitas() {
  return (
    <section id="higienitas" className="bg-[#fcfbf8] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="rounded-3xl border border-emerald-950/40 bg-gradient-to-br from-[#0b2a1f] to-[#06140e] p-8 text-white shadow-xl sm:p-12 lg:p-14">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/60 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                  <Shield className="size-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Standar Keamanan Pangan</span>
                </div>

                <h2 className="font-heading mb-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
                  Cek suhu, kemasan, dan batas waktu
                </h2>

                <p className="mb-8 max-w-xl text-sm leading-relaxed text-emerald-100/80 sm:text-base">
                  Setiap batch melewati pemeriksaan kemasan, keterangan penyimpanan, dan batas waktu sebelum tayang ke katalog.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/30 hover:bg-white/[0.07]">
                    <span className="font-heading mb-1 block text-xs font-bold text-emerald-400">
                      Kondisi Penyimpanan
                    </span>
                    <span className="block text-[11px] leading-snug text-slate-300">
                      Periksa suhu dan kesegaran saat pengambilan
                    </span>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/30 hover:bg-white/[0.07]">
                    <span className="font-heading mb-1 block text-xs font-bold text-emerald-400">
                      Kemasan Tertutup
                    </span>
                    <span className="block text-[11px] leading-snug text-slate-300">
                      Gunakan wadah tertutup rapat dan bersih
                    </span>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/30 hover:bg-white/[0.07]">
                    <span className="font-heading mb-1 block text-xs font-bold text-emerald-400">
                      Batas Waktu
                    </span>
                    <span className="block text-[11px] leading-snug text-slate-300">
                      Salurkan sebelum batas waktu berakhir
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="group flex flex-col rounded-2xl border border-white/15 bg-white/[0.07] p-6 shadow-lg transition-all duration-200 hover:border-emerald-400/30 sm:p-8">
                  <div className="motion-icon-pop mb-5 grid size-12 place-items-center rounded-xl bg-[#15803d] text-white">
                    <Leaf className="size-6 stroke-[2.2]" aria-hidden="true" />
                  </div>

                  <h3 className="font-heading mb-3 text-xl font-bold leading-snug text-white">
                    Punya makanan untuk didonasikan?
                  </h3>

                  <p className="mb-6 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    Restoran, hotel, toko roti, dan katering dapat mendaftar sebagai penyedia surplus pangan.
                  </p>

                  <Link
                    to="/register/penyedia"
                    className="rescue-action rescue-action-primary motion-action w-full text-center text-sm"
                  >
                    <span>Daftar sebagai penyedia</span>
                    <ArrowRight className="motion-arrow size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export default KomitmenHigienitas;
