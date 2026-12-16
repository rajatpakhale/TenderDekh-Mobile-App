'use client';
import { use, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Ban, BriefcaseBusiness, Building2, CalendarDays, Clock, Download, ExternalLink, FileText, FileWarning, Info, Lock, MapPin, SearchX,
} from 'lucide-react';
import { PORTAL_LABELS, formatDate, formatDateTime, formatInr, relativeTime, type TenderDetail } from '@tenderdekho/shared';
import { PreferenceMatchIndicator } from '@/components/PreferenceMatchIndicator';
import { TenderStatusBadge } from '@/components/TenderStatusBadge';
import { TrackButton } from '@/components/TrackButton';
import { useSignInPrompt } from '@/components/SignInPrompt';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { districtName } from '@/lib/labels';
import { useAddToPipeline, useConfig, useTender } from '@/lib/queries';

export default function TenderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useTender(id);

  if (q.isError) {
    if (q.error instanceof ApiError && q.error.status === 404) {
      return <EmptyState icon={<SearchX aria-hidden className="size-6" />} title="Tender not found" description="It may have been removed from the source portal, or the link is incorrect." action={<Link href="/discover" className="font-semibold text-primary-dark underline">Back to Discover</Link>} />;
    }
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  }
  if (!q.data) {
    return <div className="flex flex-col gap-4" aria-busy><Skeleton className="h-5 w-32" /><Skeleton className="h-16 w-full rounded-xl" /><Skeleton className="h-8 w-3/4" /><Skeleton className="h-40 w-full rounded-2xl" /></div>;
  }
  return <Detail t={q.data} />;
}

function DeadlineBanner({ t }: { t: TenderDetail }) {
  const base = 'flex items-start gap-3 rounded-xl border p-4 text-sm';
  if (t.status === 'cancelled') return <div role="status" className={cn(base, 'border-error-lighter bg-error-lightest text-error-dark')}><Ban aria-hidden className="mt-0.5 size-5 shrink-0" /><p><strong>Cancelled at source.</strong> The source portal lists this tender as {t.sourceStatus ?? 'cancelled'}.</p></div>;
  if (t.status === 'closed') return <div role="status" className={cn(base, 'border-disabled bg-white text-body')}><Lock aria-hidden className="mt-0.5 size-5 shrink-0" /><p><strong>This tender closed {relativeTime(t.closingAt!)}</strong> on {formatDateTime(t.closingAt)}. Bids can no longer be submitted.</p></div>;
  if (!t.closingAt) return <div role="status" className={cn(base, 'border-line bg-white')}><Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" /><p>The closing date isn&apos;t stated in the synced data. Check the official notice.</p></div>;
  const soon = t.status === 'closing_soon';
  return (
    <div role="status" className={cn(base, soon ? 'border-tertiary-lighter bg-tertiary-lightest text-tertiary-dark' : 'border-primary-light bg-primary-lighter text-primary-dark')}>
      <Clock aria-hidden className="mt-0.5 size-5 shrink-0" />
      <p><strong>Bid submission closes {relativeTime(t.closingAt)}</strong> — {formatDateTime(t.closingAt)}. Confirm the date on the official portal before submitting.</p>
    </div>
  );
}

const TABS = [
  { id: 'overview', label: 'Overview & dates' },
  { id: 'boq', label: 'BOQ & quantities' },
  { id: 'docs', label: 'Mandatory docs' },
] as const;

function Detail({ t }: { t: TenderDetail }) {
  const { data: cfg } = useConfig();
  const pipeline = useAddToPipeline();
  const toast = useToast();
  const { requireAuth } = useSignInPrompt();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closed = t.status === 'closed' || t.status === 'cancelled';

  const addToPipeline = () =>
    requireAuth('Sign in to add tenders to your bid pipeline.', () =>
      pipeline.mutate(t.id, { onSuccess: () => toast('Added to your bid pipeline as Shortlisted.'), onError: (e) => toast(e.message, 'error') }));

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const next = (n + TABS.length) % TABS.length;
    setTab(TABS[next]!.id);
    tabRefs.current[next]?.focus();
  };

  const meta: [string, string | null][] = [
    ['Estimated value', formatInr(t.estimatedValue)],
    ['EMD', formatInr(t.emd)],
    ['Tender fee', formatInr(t.tenderFee)],
    ['Published', formatDateTime(t.publishedAt)],
    ['Closing', formatDateTime(t.closingAt)],
    ['Bid opening', formatDateTime(t.openingAt)],
  ];
  const mandatory = t.documents.filter((d) => d.isMandatory);
  const optional = t.documents.filter((d) => !d.isMandatory);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/discover" className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg pr-2 text-sm font-semibold text-primary-dark hover:underline"><ArrowLeft aria-hidden className="size-4" />Back to Discover</Link>

      <DeadlineBanner t={t} />
      {t.latestCorrigendumAt && (
        <div className="flex items-start gap-3 rounded-xl border border-tertiary-lighter bg-white p-4 text-sm">
          <FileWarning aria-hidden className="mt-0.5 size-5 shrink-0 text-tertiary-dark" />
          <p><strong className="text-tertiary-dark">Corrigendum issued {formatDate(t.latestCorrigendumAt)}.</strong> {t.latestCorrigendumNote ?? 'Check the official notice for what changed.'}</p>
        </div>
      )}

      <section className="rounded-2xl border border-line bg-white p-5 sm:p-6" aria-labelledby="tender-title">
        <div className="flex flex-wrap items-center gap-2">
          <TenderStatusBadge status={t.status} />
          {t.isDevFixture && <Badge tone="attention">Sample data — not a real tender</Badge>}
          {t.inPipeline && <Badge tone="primary" icon={<BriefcaseBusiness aria-hidden className="size-3.5" />}>Pipeline: Shortlisted</Badge>}
          <span className="ml-auto text-xs text-body/80">{PORTAL_LABELS[t.sourcePortal] ?? t.sourcePortal}</span>
        </div>
        <p className="mt-3 text-xs font-medium text-body/80">NIT / Tender ID <span className="font-mono text-body">{t.nitNumber ?? t.sourceId}</span></p>
        <h1 id="tender-title" className="mt-1 text-xl font-bold leading-snug text-title sm:text-2xl">{t.title}</h1>
        <div className="mt-2 flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-5">
          <span className="inline-flex items-center gap-1.5"><Building2 aria-hidden className="size-4 text-body/70" />{[t.authority, t.department].filter(Boolean).join(' · ') || 'Authority not stated'}</span>
          <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-4 text-body/70" />{[t.location, districtName(cfg, t.district)].filter(Boolean).join(', ') || 'Location not stated'}</span>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-primary-lightest p-4 sm:grid-cols-3">
          {meta.map(([k, v]) => (
            <div key={k}><dt className="text-xs text-body/80">{k}</dt><dd className={cn('mt-0.5 text-sm font-bold', v ? 'text-title' : 'font-normal text-body/70')}>{v ?? 'Not stated'}</dd></div>
          ))}
        </dl>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <TrackButton tenderId={t.id} tracked={t.tracked} inPipeline={t.inPipeline} size="lg" />
          <Button size="lg" variant={t.inPipeline ? 'secondary' : 'primary'} disabled={t.inPipeline || closed} loading={pipeline.isPending} onClick={addToPipeline}
            leadingIcon={<BriefcaseBusiness aria-hidden className="size-5" />}>
            {t.inPipeline ? 'In your bid pipeline' : 'Add to Bid Pipeline'}
          </Button>
          {t.sourceUrl ? (
            <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-primary-light px-5 font-semibold text-primary-dark hover:bg-primary-lightest">
              Open on source portal<ExternalLink aria-hidden className="size-4" /><span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : (
            <span className="inline-flex h-12 items-center gap-2 px-2 text-sm text-body/80"><ExternalLink aria-hidden className="size-4" />Source portal link not available{t.isDevFixture ? ' for sample data' : ''}</span>
          )}
        </div>
        {closed && !t.inPipeline && <p className="mt-2 text-xs text-body/80">Closed or cancelled tenders can&apos;t be added to the pipeline.</p>}
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-label="Relevance and eligibility">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-bold text-title">Preference match</h2>
          {t.match ? (
            <div className="mt-2"><PreferenceMatchIndicator match={t.match} /><p className="mt-1 text-xs text-body/80">Based on your saved categories, district and sub-trades.</p></div>
          ) : <p className="mt-2 text-sm text-body/80">Sign in and save your work preferences to see how this tender matches them.</p>}
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-bold text-title">Eligibility information</h2>
          {t.eligibilitySummary ? <p className="mt-2 text-sm">{t.eligibilitySummary}</p> : <p className="mt-2 text-sm text-body/80">Eligibility criteria aren&apos;t available in the synced data. Read the official notice.</p>}
          {t.msmeExemption != null && <p className="mt-2 text-sm"><strong>MSME exemption:</strong> {t.msmeExemption ? 'Mentioned in the notice' : 'Not offered'}</p>}
          <p className="mt-3 text-xs text-body/80">TenderDekho doesn&apos;t decide eligibility. The issuing authority&apos;s criteria apply.</p>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white">
        <div role="tablist" aria-label="Tender information" className="flex overflow-x-auto border-b border-line px-2 [scrollbar-width:none]">
          {TABS.map((tb, i) => (
            <button key={tb.id} ref={(el) => { tabRefs.current[i] = el; }} role="tab" id={`tab-${tb.id}`} aria-selected={tab === tb.id} aria-controls={`panel-${tb.id}`} tabIndex={tab === tb.id ? 0 : -1}
              onClick={() => setTab(tb.id)} onKeyDown={(e) => onTabKey(e, i)}
              className={cn('h-12 shrink-0 border-b-2 px-4 text-sm font-semibold', tab === tb.id ? 'border-primary text-primary-dark' : 'border-transparent text-body hover:text-title')}>
              {tb.label}{tb.id === 'boq' && t.items.length ? ` (${t.items.length})` : tb.id === 'docs' && t.documents.length ? ` (${t.documents.length})` : ''}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} tabIndex={0} className="p-5">
          {tab === 'overview' && (
            <div className="flex flex-col gap-4">
              {t.description && <p className="text-sm">{t.description}</p>}
              {t.milestones.length ? (
                <ol className="flex flex-col gap-3">
                  {t.milestones.map((m) => (
                    <li key={m.label} className="flex items-start gap-3">
                      <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                      <div><p className="text-sm font-semibold text-title">{m.label}</p><p className="text-sm">{formatDateTime(m.at)}</p></div>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-sm text-body/80">No milestone dates in the synced data.</p>}
              <p className="text-xs text-body/70">
                {t.detailSyncedAt ? `Details last synced ${relativeTime(t.detailSyncedAt)}.` : t.isDevFixture ? 'Sample record — not synced from a source portal.' : 'Full details have not been synced yet.'}
              </p>
            </div>
          )}
          {tab === 'boq' && (t.items.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <caption className="sr-only">Bill of quantities</caption>
                <thead><tr className="border-b border-line text-xs text-body/80"><th scope="col" className="py-2 pr-3">#</th><th scope="col" className="py-2 pr-3">Item</th><th scope="col" className="py-2 pr-3 text-right">Quantity</th><th scope="col" className="py-2">Unit</th></tr></thead>
                <tbody>
                  {t.items.map((i) => (
                    <tr key={i.id} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-3 text-body/80">{i.lineNo}</td>
                      <td className="py-2.5 pr-3 text-title">{i.description}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{i.quantity?.toLocaleString('en-IN') ?? '—'}</td>
                      <td className="py-2.5">{i.unit ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-body/80">BOQ line items aren&apos;t available in the synced data for this tender. Check the official notice.</p>)}
          {tab === 'docs' && (t.documents.length ? (
            <div className="flex flex-col gap-5">
              {[['Mandatory documents', mandatory], ['Other documents', optional] as const].map(([title, docs]) => (docs as typeof t.documents).length > 0 && (
                <div key={title as string}>
                  <h3 className="mb-2 text-sm font-bold text-title">{title as string}</h3>
                  <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
                    {(docs as typeof t.documents).map((d) => (
                      <li key={d.id} className="flex items-center gap-3 p-3">
                        <FileText aria-hidden className="size-5 shrink-0 text-primary" />
                        <span className="flex-1 text-sm text-title">{d.name}</span>
                        {d.url ? (
                          <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary-dark hover:bg-primary-lightest"><Download aria-hidden className="size-4" />Download<span className="sr-only"> {d.name}</span></a>
                        ) : <span className="text-xs text-body/70">File not in synced data</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-body/80">The document list isn&apos;t available in the synced data for this tender.</p>)}
        </div>
      </section>
    </div>
  );
}
