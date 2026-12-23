'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from './cn';

/** Toggle chip (filter chip / quick filter / multi-select option). */
export function Chip({ selected, icon, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean; icon?: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors whitespace-nowrap',
        selected ? 'border-title bg-title text-white' : 'border-primary-lighter bg-white text-title shadow-sm hover:bg-primary-lightest',
        className,
      )}
      {...rest}
    >
      {selected ? <Check aria-hidden className="size-4" /> : icon}
      {children}
    </button>
  );
}
