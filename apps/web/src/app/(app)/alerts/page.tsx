'use client';
import Link from 'next/link';
import { ArrowUpRight, Bell, BookmarkCheck, Clock, FileWarning } from 'lucide-react';
import { formatDateTime, relativeTime } from '@tenderdekho/shared';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { cn } from '@/components/ui/cn';
import { districtName } from '@/lib/labels';
import { useAlerts, useConfig } from '@/lib/queries';

export default function AlertsPage() {
  const q = useAlerts();
  const { data: cfg } = useConfig();
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[2rem] font-semibold leading-tight text-title sm:text-[2.6rem]">Your <span className="text-body/45">alerts</span></h1>
        <p className="mt-1 text-sm">
          Tenders closing within {cfg?.alertWindows.closingSoonDays ?? 3} days and corrigenda from the last {cfg?.alertWindows.corrigendumLookbackDays ?? 14} days. Tracked tenders are listed first.
        </p>
        <p className="mt-1 text-xs text-body/80">Alerts appear in the app only. Push, SMS and WhatsApp delivery aren&apos;t available yet.</p>
      </div>
      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !q.data ? (
        <div className="flex flex-col gap-3" aria-busy>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-3xl" />)}</div>
      ) : q.data.items.length === 0 ? (
        <EmptyState icon={<Bell aria-hidden className="size-6" />} title="No alerts right now" description="Nothing is closing soon and no recent corrigenda have been issued." />
      ) : (
        <ul className="flex flex-col gap-3">
          {q.data.items.map((a) => {
            const corr = a.type === 'corrigendum';
            return (
              <li key={a.id}>
                <Link href={`/tenders/${a.tender.id}`} className="card group flex items-center gap-4 p-4 hover:ring-2 hover:ring-primary-lighter">
                  <span className={cn('icon-tile size-12 shrink-0', corr ? 'bg-tertiary-lightest text-tertiary-dark' : 'bg-primary-lightest text-primary-dark')}>
                    {corr ? <FileWarning aria-hidden className="size-5" /> : <Clock aria-hidden className="size-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge tone={corr ? 'attention' : 'primary'}>{corr ? 'Corrigendum' : 'Closing soon'}</Badge>
                      {a.tracked && <Badge tone="positive" icon={<BookmarkCheck aria-hidden className="size-3.5" />}>Tracked</Badge>}
                      {a.tender.isDevFixture && <Badge tone="muted">Sample data</Badge>}
                    </span>
                    <span className="mt-1.5 block font-semibold text-title">{a.tender.title}</span>
                    <span className="mt-0.5 block text-sm">{corr ? a.message : `Closes ${relativeTime(a.at)} · ${formatDateTime(a.at)}`}</span>
                    <span className="mt-0.5 block text-xs text-body/80">
                      {[a.tender.authority, districtName(cfg, a.tender.district)].filter(Boolean).join(' · ')}
                      {corr && <> · Issued <time dateTime={a.at}>{relativeTime(a.at)}</time></>}
                    </span>
                  </span>
                  <span aria-hidden className="icon-tile size-10 shrink-0 border border-primary-lighter text-title group-hover:border-title group-hover:bg-title group-hover:text-white"><ArrowUpRight className="size-5" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
