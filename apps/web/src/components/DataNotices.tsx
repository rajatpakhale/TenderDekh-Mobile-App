'use client';
import { Clock, FlaskConical } from 'lucide-react';
import { relativeTime } from '@tenderdekho/shared';
import { useSyncStatus } from '@/lib/queries';

/** Honest freshness: when the tender data was last synced. Never claims "live". */
export function DataFreshness() {
  const { data } = useSyncStatus();
  if (!data) return null;
  return (
    <p className="inline-flex items-center gap-1.5 text-xs text-body/80">
      <Clock aria-hidden className="size-3.5" />
      {data.lastSuccessfulListSyncAt ? `Tender data last synced ${relativeTime(data.lastSuccessfulListSyncAt)}` : 'No tender sync has completed yet'}
    </p>
  );
}

export function SampleDataBanner() {
  const { data } = useSyncStatus();
  if (!data?.devFixtureCount) return null;
  return (
    <div role="note" className="flex items-start gap-3 rounded-xl border border-tertiary-lighter bg-tertiary-lightest p-3 text-sm text-tertiary-dark">
      <FlaskConical aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p><strong>Development sample data.</strong> {data.devFixtureCount} records marked &ldquo;Sample data&rdquo; are fixtures for building and testing the app. They are not real tenders.</p>
    </div>
  );
}
