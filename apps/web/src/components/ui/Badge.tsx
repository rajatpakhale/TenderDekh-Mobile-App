import type { ReactNode } from 'react';
import { cn } from './cn';

type Tone = 'neutral' | 'primary' | 'positive' | 'attention' | 'danger' | 'muted';
const tones: Record<Tone, string> = {
  neutral: 'bg-primary-lightest text-body border-primary-lighter',
  primary: 'bg-primary-lighter text-primary-dark border-primary-light',
  positive: 'bg-secondary-lighter text-secondary-dark border-secondary-light',
  attention: 'bg-tertiary-lightest text-tertiary-dark border-tertiary-lighter',
  danger: 'bg-error-lightest text-error-dark border-error-lighter',
  muted: 'bg-white text-body/80 border-disabled',
};

export function Badge({ tone = 'neutral', icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)}>
      {icon}
      {children}
    </span>
  );
}
