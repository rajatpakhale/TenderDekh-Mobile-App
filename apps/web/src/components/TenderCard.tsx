'use client';
import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, Building2, CalendarDays, FileWarning, MapPin } from 'lucide-react';
import { PORTAL_LABELS, formatDateTime, formatInr, relativeTime, type TenderSummary } from '@tenderdekho/shared';
import { districtName } from '@/lib/labels';
import { useConfig, useMe } from '@/lib/queries';
import { PreferenceMatchIndicator } from './PreferenceMatchIndicator';
import { TenderStatusBadge } from './TenderStatusBadge';
import { TrackButton } from './TrackButton';
import { Badge } from './ui/Badge';
import { cn } from './ui/cn';

const NOT_STATED = <span className="font-normal text-body/70">Not stated</span>;

export function TenderCard({ tender: t, tourTarget }: { tender: TenderSummary; tourTarget?: boolean }) {
  const { data: cfg } = useConfig();
  const { data: me } = useMe();
  const value = formatInr(t.estimatedValue);
  const emd = formatInr(t.emd);
  const soon = t.status === 'closing_soon';
  const closed = t.status === 'closed' || t.status === 'cancelled';

  return (
    <article
      data-tour={tourTarget ? 'tender-card' : undefined}
      aria-labelledby={`t-${t.id}`}
      className={cn('rounded-2xl border bg-white p-4 sm:p-5', closed ? 'border-disabled' : 'border-line hover:border-primary-light')}
    >
      <div className="flex flex-wrap items-center gap-2">
        <TenderStatusBadge status={t.status} />
        {t.isDevFixture && <Badge tone="attention">Sample data</Badge>}
        {t.corrigendumCount > 0 && <Badge tone="attention" icon={<FileWarning aria-hidden className="size-3.5" />}>Corrigendum</Badge>}
        {t.inPipeline && <Badge tone="primary" icon={<BriefcaseBusiness aria-hidden className="size-3.5" />}>In pipeline</Badge>}
        <span className="ml-auto text-xs text-body/80">{PORTAL_LABELS[t.sourcePortal] ?? t.sourcePortal}</span>
      </div>

      <p className="mt-3 text-xs font-medium text-body/80">Tender ID <span className="font-mono text-body">{t.nitNumber ?? t.sourceId}</span></p>
      <h3 id={`t-${t.id}`} className="mt-1 text-base font-bold leading-snug text-title sm:text-lg">
        <Link href={`/tenders/${t.id}`} className="hover:text-primary-dark hover:underline">{t.title}</Link>
      </h3>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5"><Building2 aria-hidden className="size-4 shrink-0 text-body/70" />{t.authority ?? t.department ?? 'Authority not stated'}</span>
        <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-4 shrink-0 text-body/70" />{districtName(cfg, t.district) ?? 'District not stated'}</span>
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-primary-lightest p-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs text-body/80">Tender value</dt>
          <dd className="mt-0.5 text-sm font-bold text-title">{value ?? NOT_STATED}</dd>
        </div>
        <div>
          <dt className="text-xs text-body/80">EMD</dt>
          <dd className="mt-0.5 text-sm font-bold text-title">{emd ?? NOT_STATED}</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="flex items-center gap-1 text-xs text-body/80"><CalendarDays aria-hidden className="size-3.5" />{closed ? 'Closed' : 'Closes'}</dt>
          <dd className={cn('mt-0.5 text-sm font-bold', soon ? 'text-tertiary-dark' : 'text-title')}>
            {t.closingAt ? (
              <>
                {!closed && <span className="block">{relativeTime(t.closingAt).replace(/^in /, 'In ')}</span>}
                <span className={cn('block', !closed && 'text-xs font-medium text-body')}>{formatDateTime(t.closingAt)}</span>
              </>
            ) : NOT_STATED}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {t.match ? <PreferenceMatchIndicator match={t.match} tourTarget={tourTarget} /> : <span className="text-xs text-body/80">{me ? 'Save work preferences in Profile to see a preference match.' : 'Sign in and save preferences to see a preference match.'}</span>}
        <div className="ml-auto flex items-center gap-2">
          <TrackButton tenderId={t.id} tracked={t.tracked} inPipeline={t.inPipeline} tourTarget={tourTarget} />
          <Link href={`/tenders/${t.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark">
            View details<ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
