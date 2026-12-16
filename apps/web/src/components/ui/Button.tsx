'use client';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from './cn';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'ghost';
type Size = 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark active:bg-primary-dark disabled:bg-disabled disabled:text-body/60',
  secondary: 'bg-white text-title border border-primary-lighter shadow-sm hover:bg-primary-lightest active:bg-primary-lighter disabled:text-label disabled:border-disabled',
  tertiary: 'bg-transparent text-primary-dark hover:bg-primary-lightest active:bg-primary-lighter disabled:text-label',
  destructive: 'bg-error text-white hover:bg-error-dark disabled:bg-disabled',
  ghost: 'bg-transparent text-body hover:bg-primary-lightest active:bg-primary-lighter disabled:text-label',
};
// Both sizes meet the 40px minimum touch target from DESIGN.md §4.
const sizes: Record<Size, string> = { md: 'h-11 px-5 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2.5' };

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant; size?: Size; loading?: boolean; leadingIcon?: ReactNode; trailingIcon?: ReactNode; fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, leadingIcon, trailingIcon, fullWidth, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold transition-colors select-none disabled:cursor-not-allowed whitespace-nowrap',
        variants[variant], sizes[size], fullWidth && 'w-full', className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : leadingIcon}
      {children}
      {!loading && trailingIcon}
    </button>
  );
});

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex size-11 items-center justify-center rounded-full text-title hover:bg-primary-lightest active:bg-primary-lighter disabled:text-label', className)}
      {...rest}
    >
      {children}
    </button>
  );
}
