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
        'inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors whitespace-nowrap',
        selected ? 'border-primary bg-primary-lighter text-primary-dark' : 'border-primary-light bg-white text-body hover:bg-primary-lightest',
        className,
      )}
      {...rest}
    >
      {selected ? <Check aria-hidden className="size-4" /> : icon}
      {children}
    </button>
  );
}
