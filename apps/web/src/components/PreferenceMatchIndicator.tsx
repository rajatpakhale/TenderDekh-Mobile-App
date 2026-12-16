'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { Check, Info, X } from 'lucide-react';
import type { PreferenceMatch } from '@tenderdekho/shared';
import { cn } from './ui/cn';

/**
 * Preference match — how a tender lines up with the user's SAVED PREFERENCES.
 * Deliberately blue, not green, and always labelled, so it is never read as an eligibility verdict.
 */
export function PreferenceMatchIndicator({ match, tourTarget }: { match: PreferenceMatch; tourTarget?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  return (
    <div ref={ref} className="relative" data-tour={tourTarget ? 'match-indicator' : undefined}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm hover:bg-primary-lightest"
      >
        <span className="relative h-2 w-14 overflow-hidden rounded-full bg-primary-lighter" aria-hidden>
          <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${match.score}%` }} />
        </span>
        <span className="font-semibold text-primary-dark">{match.score}%</span>
        <span className="text-body">preference match</span>
        <Info aria-hidden className="size-4 text-primary" />
      </button>
      {open && (
        <div id={id} role="dialog" aria-label="About this preference match" className="absolute bottom-12 left-0 z-20 w-72 rounded-xl border border-line bg-white p-4 text-sm shadow-lg">
          <p className="font-semibold text-title">Matched against your saved preferences</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {match.criteria.map((c) => (
              <li key={c.key} className="flex items-start gap-2">
                {c.matched ? <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-secondary-dark" /> : <X aria-hidden className="mt-0.5 size-4 shrink-0 text-body/60" />}
                <span className={cn(!c.matched && 'text-body/80')}>{c.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg bg-tertiary-lightest p-2.5 text-xs text-tertiary-dark">
            This is not an eligibility check. Always read the tender&apos;s own eligibility criteria before bidding.
          </p>
        </div>
      )}
    </div>
  );
}
