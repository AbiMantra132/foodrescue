import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export function DonationPhoto({ src, title, className }: { src?: string; title: string; className: string }) {
  const [failedSource, setFailedSource] = useState<string>();

  if (!src || failedSource === src) {
    return (
      <div className={`grid place-content-center justify-items-center gap-2 bg-slate-100 text-xs text-slate-600 ${className}`}>
        <ImageOff className="size-5" aria-hidden="true" />
        <span>Foto tidak tersedia</span>
      </div>
    );
  }

  return <img src={src} alt={title} loading="lazy" onError={() => setFailedSource(src)} className={className} />;
}
