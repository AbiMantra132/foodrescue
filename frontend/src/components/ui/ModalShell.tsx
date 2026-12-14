import { useEffect, type ReactNode } from 'react';

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  maxWidthClass?: string;
  className?: string;
  children: ReactNode;
}

export function ModalShell({
  open,
  onClose,
  titleId,
  maxWidthClass = 'max-w-md',
  className = 'p-6',
  children,
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`motion-modal w-full ${maxWidthClass} rounded-2xl border border-[#e6e4dd] bg-white shadow-xl ${className}`}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
