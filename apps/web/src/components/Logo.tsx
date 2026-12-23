import { Landmark } from 'lucide-react';
import { cn } from './ui/cn';

/** Placeholder wordmark — no logo asset has been supplied yet. */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-bold text-title', className)}>
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white"><Landmark aria-hidden className="size-5" /></span>
      {!compact && <span className="text-lg tracking-tight">Tender<span className="text-primary">Dekho</span></span>}
      {compact && <span className="sr-only">TenderDekho</span>}
    </span>
  );
}
