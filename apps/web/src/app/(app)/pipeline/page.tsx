'use client';
import Link from 'next/link';
import { BriefcaseBusiness, Info } from 'lucide-react';
import { formatDate } from '@tenderdekho/shared';
import { SignedOutState } from '@/components/SignedOutState';
import { TenderCard } from '@/components/TenderCard';
import { EmptyState, ErrorState, TenderCardSkeleton } from '@/components/ui/States';
import { useConfig, useMe, usePipeline } from '@/lib/queries';

export default function PipelinePage() {
  const me = useMe();
  const { data: cfg } = useConfig();
  const q = usePipeline(!!me.data);
  // Only stages confirmed in the product baseline are shown (currently: Shortlisted).
  const stages = cfg?.pipelineStages ?? [{ value: 'shortlisted', label: 'Shortlisted' }];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-title">Bid pipeline</h1>
        <p className="mt-1 text-sm">Tenders you&apos;re actively considering. Bids are submitted on the official source portal.</p>
      </div>
      {me.isLoading ? <TenderCardSkeleton /> : !me.data ? (
        <SignedOutState icon={<BriefcaseBusiness aria-hidden className="size-6" />} title="Sign in to use your bid pipeline" description="Your pipeline is saved to your account so you can manage shortlisted tenders." />
      ) : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !q.data ? (
        <div className="flex flex-col gap-4"><TenderCardSkeleton /></div>
      ) : q.data.items.length === 0 ? (
        <EmptyState icon={<BriefcaseBusiness aria-hidden className="size-6" />} title="Your bid pipeline is empty" description="Open a tender and choose “Add to Bid Pipeline”. It will appear here under Shortlisted."
          action={<Link href="/discover" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white">Discover tenders</Link>} />
      ) : (
        stages.map((s) => {
          const items = q.data.items.filter((t) => (t.pipelineStage ?? 'shortlisted') === s.value);
          return (
            <section key={s.value} aria-labelledby={`stage-${s.value}`} className="flex flex-col gap-3">
              <h2 id={`stage-${s.value}`} className="flex items-center gap-2 text-base font-bold text-title">{s.label}<span className="rounded-full bg-primary-lighter px-2 py-0.5 text-xs text-primary-dark">{items.length}</span></h2>
              <ul className="flex flex-col gap-4">
                {items.map((t) => (
                  <li key={t.id} className="flex flex-col gap-1">
                    <TenderCard tender={t} />
                    {t.pipelineAddedAt && <p className="px-1 text-xs text-body/80">Added to pipeline {formatDate(t.pipelineAddedAt)}</p>}
                  </li>
                ))}
              </ul>
              <p className="flex items-start gap-2 text-xs text-body/80"><Info aria-hidden className="mt-0.5 size-4 shrink-0" />More stages (for example preparing documents or submitted) aren&apos;t available yet. To remove a tender, untrack it.</p>
            </section>
          );
        })
      )}
    </div>
  );
}
