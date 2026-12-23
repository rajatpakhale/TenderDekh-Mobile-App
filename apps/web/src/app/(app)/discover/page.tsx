'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, SearchX, X } from 'lucide-react';
import { AdvancedFilters, QuickFilters, SearchBar, SortSelect, rangeLabel, type Filters } from '@/components/DiscoverFilters';
import { ProfileCompletionCard } from '@/components/ProfileCompletion';
import { DataFreshness, SampleDataBanner } from '@/components/DataNotices';
import { TenderCard } from '@/components/TenderCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton, TenderCardSkeleton } from '@/components/ui/States';
import { categoryName, districtName, subTradeName } from '@/lib/labels';
import { useConfig, useMe, useTenders } from '@/lib/queries';

export default function DiscoverPage() {
  return (
    <Suspense fallback={<DiscoverSkeleton />}>
      <Discover />
    </Suspense>
  );
}

function DiscoverSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-56" /><Skeleton className="h-14 w-full rounded-2xl" />
      <TenderCardSkeleton /><TenderCardSkeleton />
    </div>
  );
}

function Discover() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const cfg = useConfig();
  const { data: me } = useMe();

  const f: Filters = {
    q: sp.get('q') ?? '',
    quick: sp.get('quick') ?? '',
    district: sp.get('district') ?? '',
    category: sp.get('category') ?? '',
    subTrades: (sp.get('subTrades') ?? '').split(',').filter(Boolean),
    sort: sp.get('sort') ?? 'newest',
    value: sp.get('value') ?? '',
  };
  const myRange = me && (me.business.preferredValueMin != null || me.business.preferredValueMax != null)
    ? { min: me.business.preferredValueMin, max: me.business.preferredValueMax } : null;
  const page = Math.max(1, Number(sp.get('page')) || 1);
  const fitAvailable = !!me && (me.preferences.categories.length > 0 || !!me.user.district);

  const pending = useRef<string | null>(null);
  useEffect(() => { pending.current = null; }, [sp]);

  // Filter state lives in the URL so results are shareable and Back works.
  const set = useCallback((patch: Partial<Filters> & { page?: number }) => {
    // Build on the latest requested params, not the render-time snapshot, so rapid successive
    // changes (e.g. clear search, then pick a quick filter) don't drop each other.
    const next = new URLSearchParams(pending.current ?? sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      const val = Array.isArray(v) ? v.join(',') : String(v ?? '');
      if (val && !(k === 'sort' && val === 'newest') && !(k === 'page' && val === '1')) next.set(k, val); else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    const qs = next.toString();
    pending.current = qs;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [router, pathname, sp]);

  const apiParams = useMemo(() => {
    const p = new URLSearchParams();
    if (f.q) p.set('q', f.q);
    if (f.quick) p.set('quick', f.quick);
    if (f.district) p.set('district', f.district);
    if (f.category) p.set('category', f.category);
    if (f.subTrades.length) p.set('subTrades', f.subTrades.join(','));
    if (f.value === 'mine' && myRange) {
      if (myRange.min != null) p.set('minValue', String(myRange.min));
      if (myRange.max != null) p.set('maxValue', String(myRange.max));
    }
    p.set('sort', f.sort === 'fit' && !fitAvailable ? 'newest' : f.sort);
    p.set('page', String(page));
    return p;
  }, [sp.toString(), fitAvailable, myRange?.min, myRange?.max]); // eslint-disable-line react-hooks/exhaustive-deps

  const tenders = useTenders(apiParams);

  if (cfg.isError) return <ErrorState error={cfg.error} onRetry={() => cfg.refetch()} />;
  if (!cfg.data) return <DiscoverSkeleton />;

  const active: { key: string; label: string; clear: Partial<Filters> }[] = [];
  if (f.q) active.push({ key: 'q', label: `“${f.q}”`, clear: { q: '' } });
  if (f.quick) active.push({ key: 'quick', label: cfg.data.quickFilters.find((q) => q.value === f.quick)?.label ?? f.quick, clear: { quick: '' } });
  if (f.district) active.push({ key: 'district', label: districtName(cfg.data, f.district)!, clear: { district: '' } });
  if (f.category) active.push({ key: 'category', label: categoryName(cfg.data, f.category)!, clear: { category: '', subTrades: [] } });
  for (const s of f.subTrades) active.push({ key: `sub-${s}`, label: subTradeName(cfg.data, s), clear: { subTrades: f.subTrades.filter((x) => x !== s) } });
  if (f.value === 'mine' && myRange) active.push({ key: 'value', label: `Value ${rangeLabel(myRange)}`, clear: { value: '' } });
  const advancedCount = [f.district, f.category, f.value === 'mine' && myRange ? 'v' : ''].filter(Boolean).length + f.subTrades.length;
  const clearAll = () => {
    pending.current = f.sort !== 'newest' ? `sort=${f.sort}` : '';
    router.replace(f.sort !== 'newest' ? `${pathname}?sort=${f.sort}` : pathname, { scroll: false });
  };

  const data = tenders.data;

  return (
    <div data-tour="discover-main" className="flex flex-col gap-5">
      <div>
        <h1 data-tour="discover-heading" className="text-[2rem] font-semibold leading-[1.1] tracking-tight text-title sm:text-[2.6rem]">
          Discover <span className="text-body/45">tenders</span>
        </h1>
        <p className="mt-2 text-sm sm:text-base">Find government opportunities relevant to your business.</p>
      </div>

      {me && <ProfileCompletionCard me={me} />}

      <SampleDataBanner />
      <SearchBar value={f.q} onChange={(q) => set({ q })} />
      <QuickFilters cfg={cfg.data} value={f.quick} onChange={(quick) => set({ quick })} />
      <AdvancedFilters cfg={cfg.data} f={f} set={set} activeCount={advancedCount} myRange={myRange} />
      {f.value === 'mine' && myRange && <p className="-mt-2 text-xs text-body">Tenders without a stated value are hidden while the value filter is on.</p>}

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {active.map((a) => (
            <button key={a.key} type="button" onClick={() => set(a.clear)} aria-label={`Remove filter ${a.label}`}
              className="inline-flex h-10 items-center gap-1 rounded-full bg-title pl-4 pr-2.5 text-sm font-medium text-white hover:bg-body">
              {a.label}<X aria-hidden className="size-4" />
            </button>
          ))}
          <button type="button" onClick={clearAll} className="h-9 px-2 text-sm font-semibold text-primary-dark underline-offset-2 hover:underline">Clear all</button>
        </div>
      )}

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-lg font-semibold text-title" aria-live="polite">
            {data ? `${data.total.toLocaleString('en-IN')} open tender${data.total === 1 ? '' : 's'}` : 'Loading tenders…'}
            {tenders.isFetching && data && <span className="ml-2 font-normal text-body/70">Updating…</span>}
          </p>
          <DataFreshness />
        </div>
        <SortSelect cfg={cfg.data} value={f.sort === 'fit' && !fitAvailable ? 'newest' : f.sort} onChange={(sort) => set({ sort })} fitAvailable={fitAvailable} />
      </div>

      {tenders.isError && !data ? (
        <ErrorState error={tenders.error} onRetry={() => tenders.refetch()} />
      ) : !data ? (
        <div className="flex flex-col gap-4" aria-busy><TenderCardSkeleton /><TenderCardSkeleton /><TenderCardSkeleton /></div>
      ) : data.items.length === 0 ? (
        active.length ? (
          <EmptyState icon={<SearchX aria-hidden className="size-6" />} title="No tenders match these filters"
            description="Try a different search term, remove a filter, or choose another district."
            action={<Button variant="secondary" onClick={clearAll}>Clear all filters</Button>} />
        ) : (
          <EmptyState icon={<SearchX aria-hidden className="size-6" />} title="No open tenders available yet"
            description="Tender data appears here after the sync worker imports notices from the source portals." />
        )
      ) : (
        <>
          {tenders.isError && <p role="alert" className="rounded-lg bg-error-lightest p-3 text-sm text-error-dark">Couldn&apos;t refresh results: {tenders.error.message} Showing the last loaded list.</p>}
          <ul className="flex flex-col gap-4">
            {data.items.map((t, i) => <li key={t.id}><TenderCard tender={t} tourTarget={i === 0} /></li>)}
          </ul>
          {(data.page > 1 || data.hasMore) && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button variant="secondary" disabled={data.page <= 1} leadingIcon={<ChevronLeft aria-hidden className="size-4" />} onClick={() => { set({ page: data.page - 1 }); window.scrollTo({ top: 0 }); }}>Previous</Button>
              <span className="text-sm">Page {data.page} of {Math.max(1, Math.ceil(data.total / data.pageSize))}</span>
              <Button variant="secondary" disabled={!data.hasMore} trailingIcon={<ChevronRight aria-hidden className="size-4" />} onClick={() => { set({ page: data.page + 1 }); window.scrollTo({ top: 0 }); }}>Next</Button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
