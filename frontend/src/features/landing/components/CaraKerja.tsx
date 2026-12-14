import { ClipboardList, ShieldCheck, HeartHandshake, Truck } from 'lucide-react';
import { ScrollReveal } from '../../../components/ui/ScrollReveal';

const STEPS = [
  {
    num: '01',
    icon: ClipboardList,
    title: 'Tambah donasi',
    desc: 'Penyedia mengisi berat pangan, mengunggah foto, dan menentukan batas pengambilan.',
  },
  {
    num: '02',
    icon: ShieldCheck,
    title: 'Cek kelayakan',
    desc: 'Admin memverifikasi kemasan, kondisi fisik, dan sisa waktu pengambilan.',
  },
  {
    num: '03',
    icon: HeartHandshake,
    title: 'Klaim donasi',
    desc: 'Pengelola memilih batch pangan terverifikasi yang siap dijemput posko.',
  },
  {
    num: '04',
    icon: Truck,
    title: 'Ambil dan konfirmasi',
    desc: 'Pengelola menjemput pangan dan mengunggah bukti penerimaan sebelum batas waktu.',
  },
];

export function CaraKerja() {
  return (
    <section id="cara-kerja" className="border-t border-b border-[#e6e4dd] bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="font-heading mb-3 text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
            Cara kerja
          </h2>
          <p className="text-sm text-[#475569] sm:text-base">
            Alur penyaluran surplus dari penyedia makanan hingga lembaga pengelola.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => {
            const IconComponent = step.icon;
            return (
              <ScrollReveal key={step.num} delayMs={index * 70} className="h-full">
                <div className="portal-surface motion-card group flex h-full flex-col items-start p-6 sm:p-7">
                  <div className="mb-4 font-mono text-3xl font-extrabold text-slate-300 transition-colors duration-200 select-none group-hover:text-[#15803d]/45 sm:text-4xl">
                    {step.num}
                  </div>

                  <div className="motion-icon-pop mb-5 grid size-11 shrink-0 place-items-center rounded-xl border border-[#dcfce7] bg-[#ecfdf3] text-[#15803d] group-hover:bg-[#15803d] group-hover:text-white">
                    <IconComponent className="size-5 stroke-[2.2]" aria-hidden="true" />
                  </div>

                  <h3 className="font-heading mb-2 text-base font-bold leading-snug text-[#0f172a] sm:text-lg">
                    {step.title}
                  </h3>

                  <p className="text-xs leading-relaxed text-[#475569] sm:text-sm">{step.desc}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default CaraKerja;
