'use client';
import type { ReactNode } from 'react';
import { CircleAlert, RefreshCw, WifiOff } from 'lucide-react';
import { NetworkError } from '@/lib/api';
import { Button } from './Button';
import { cn } from './cn';

export function EmptyState({ icon, title, description, action, className }: { icon: ReactNode; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center rounded-2xl border border-dashed border-primary-light bg-white px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary-lighter text-primary">{icon}</div>
      <h2 className="text-base font-bold text-title">{title}</h2>
      {description && <div className="mt-1 max-w-sm text-sm">{description}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title }: { error: unknown; onRetry?: () => void; title?: string }) {
  const offline = error instanceof NetworkError;
  return (
    <EmptyState
      className="border-error-lighter"
      icon={offline ? <WifiOff aria-hidden className="size-6" /> : <CircleAlert aria-hidden className="size-6" />}
      title={title ?? (offline ? "You're offline or the server can't be reached" : "We couldn't load this")}
      description={(error as Error)?.message}
      action={onRetry && <Button variant="secondary" leadingIcon={<RefreshCw aria-hidden className="size-4" />} onClick={onRetry}>Try again</Button>}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-primary-lighter', className)} />;
}

export function TenderCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="flex gap-2"><Skeleton className="h-5 w-16" /><Skeleton className="h-5 w-28" /></div>
      <Skeleton className="mt-4 h-5 w-4/5" />
      <Skeleton className="mt-2 h-4 w-1/2" />
      <div className="mt-5 grid grid-cols-3 gap-4"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
    </div>
  );
}
