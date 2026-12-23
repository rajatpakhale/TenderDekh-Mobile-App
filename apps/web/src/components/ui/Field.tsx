'use client';
import { useId, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from './cn';

interface FieldProps {
  label: string; hint?: string; error?: string; required?: boolean; hideOptional?: boolean; children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

/** Persistent label, hint and inline error placed next to the field (DESIGN.md §10). */
export function Field({ label, hint, error, required, hideOptional, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-title">
        {label}{' '}
        {required ? <span className="text-error" aria-hidden>*</span> : hideOptional ? null : <span className="font-normal text-body/70">(optional)</span>}
      </label>
      {hint && <p id={hintId} className="text-xs text-body/80">{hint}</p>}
      {children({ id, describedBy: [hintId, errId].filter(Boolean).join(' ') || undefined, invalid: !!error })}
      {error && (
        <p id={errId} className="flex items-start gap-1.5 text-sm text-error" role="alert">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

const control = 'h-12 w-full rounded-2xl border bg-white px-4 text-base text-title placeholder:text-label read-only:bg-primary-lightest read-only:text-body disabled:bg-primary-lightest disabled:text-label';

export function TextInput({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input aria-invalid={invalid || undefined} className={cn(control, invalid ? 'border-error' : 'border-primary-lighter focus:border-primary', className)} {...rest} />;
}

export function Select({ invalid, className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select aria-invalid={invalid || undefined} className={cn(control, 'appearance-auto pr-8', invalid ? 'border-error' : 'border-primary-lighter focus:border-primary', className)} {...rest}>
      {children}
    </select>
  );
}
