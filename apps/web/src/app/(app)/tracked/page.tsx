'use client';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { SignedOutState } from '@/components/SignedOutState';
import { TenderCard } from '@/components/TenderCard';
import { EmptyState, ErrorState, TenderCardSkeleton } from '@/components/ui/States';
import { useMe, useTracked } from '@/lib/queries';

export default function TrackedPage() {
  const me = useMe();
  const q = useTracked(!!me.data);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[2rem] font-semibold leading-tight text-title sm:text-[2.6rem]">Tracked <span className="text-body/45">tenders</span></h1>
        <p className="mt-1 text-sm">Tenders you&apos;ve saved to revisit. Closed tenders stay here so you keep a record.</p>
      </div>
      {me.isLoading ? <TenderCardSkeleton /> : !me.data ? (
        <SignedOutState icon={<Bookmark aria-hidden className="size-6" />} title="Sign in to see tracked tenders" description="Tracking saves tenders to your account so you can find them later." />
      ) : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : !q.data ? (
        <div className="flex flex-col gap-4"><TenderCardSkeleton /><TenderCardSkeleton /></div>
      ) : q.data.items.length === 0 ? (
        <EmptyState icon={<Bookmark aria-hidden className="size-6" />} title="No tracked tenders yet" description="Use Track on any tender card to save it here."
          action={<Link href="/discover" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-dark">Discover tenders</Link>} />
      ) : (
        <>
          <p className="text-lg font-semibold text-title">{q.data.items.length} tracked</p>
          <ul className="flex flex-col gap-4">{q.data.items.map((t) => <li key={t.id}><TenderCard tender={t} /></li>)}</ul>
        </>
      )}
    </div>
  );
}
