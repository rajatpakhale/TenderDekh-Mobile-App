'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';

/** Native <dialog>: built-in focus trapping, Esc to close, inert background. */
export function Dialog({ open, onClose, title, description, children, sheet }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; sheet?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="dialog-title"
      className={sheet
        ? 'mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl border border-line bg-white p-0 text-body shadow-xl backdrop:bg-title/50 sm:m-auto sm:w-[min(28rem,calc(100vw-2rem))] sm:rounded-2xl'
        : 'm-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-0 text-body shadow-xl backdrop:bg-title/50'}
    >
      {open && (
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="dialog-title" className="text-lg font-bold text-title">{title}</h2>
            <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-2"><X aria-hidden className="size-5" /></IconButton>
          </div>
          {description && <p className="mt-1 text-sm">{description}</p>}
          <div className="mt-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
