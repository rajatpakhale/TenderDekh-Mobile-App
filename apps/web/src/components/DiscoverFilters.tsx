'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, CalendarDays, ChevronDown, Funnel, IndianRupee, Search, SlidersHorizontal, X } from 'lucide-react';
import type { ConfigResponse } from '@tenderdekho/shared';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { Dialog } from './ui/Dialog';
import { Select } from './ui/Field';
import { cn } from './ui/cn';

export interface Filters { q: string; quick: string; district: string; category: string; subTrades: string[]; sort: string }

export function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const first = useRef(true);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => text !== value && onChange(text.trim()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <form role="search" data-tour="search" onSubmit={(e) => { e.preventDefault(); onChange(text.trim()); }} className="relative">
      <label htmlFor="tender-search" className="sr-only">Search tenders</label>
      <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary" />
      <input
        id="tender-search"
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search tender title, department, location or tender ID"
        className="h-14 w-full rounded-2xl border border-primary-light bg-white pl-12 pr-12 text-base text-title shadow-sm placeholder:text-label focus:border-primary"
      />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => { setText(''); onChange(''); }} className="absolute right-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-body hover:bg-primary-lightest">
          <X aria-hidden className="size-5" />
        </button>
      )}
    </form>
  );
}

const quickIcons: Record<string, React.ReactNode> = {
  today: <CalendarDays aria-hidden className="size-4" />,
  '7d': <CalendarDays aria-hidden className="size-4" />,
  high: <IndianRupee aria-hidden className="size-4" />,
};

export function QuickFilters({ cfg, value, onChange }: { cfg: ConfigResponse; value: string; onChange: (v: string) => void }) {
  return (
    <div data-tour="quick-filters" role="group" aria-label="Quick filters" className="flex flex-wrap gap-2">
      {cfg.quickFilters.map((q) => (
        <Chip key={q.value} selected={value === q.value} icon={quickIcons[q.value]} onClick={() => onChange(value === q.value ? '' : q.value)}>{q.label}</Chip>
      ))}
    </div>
  );
}

function SubTradePicker({ options, value, onChange }: { options: { slug: string; name: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const label = value.length ? `Sub-trade (${value.length})` : 'Any sub-trade';
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} disabled={!options.length}
        className={cn('flex h-11 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-base text-title disabled:text-label', value.length ? 'border-primary' : 'border-primary-light')}>
        <span className="truncate">{options.length ? label : 'No sub-trades'}</span><ChevronDown aria-hidden className="size-4 shrink-0" />
      </button>
      {open && (
        <fieldset className="absolute left-0 top-12 z-20 w-64 rounded-xl border border-line bg-white p-2 shadow-lg">
          <legend className="sr-only">Sub-trades</legend>
          {options.map((o) => (
            <label key={o.slug} className="flex h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-primary-lightest">
              <input type="checkbox" className="size-4 accent-[#1B60E0]" checked={value.includes(o.slug)} onChange={(e) => onChange(e.target.checked ? [...value, o.slug] : value.filter((v) => v !== o.slug))} />
              {o.name}
            </label>
          ))}
          {value.length > 0 && <button type="button" onClick={() => onChange([])} className="mt-1 h-10 w-full rounded-lg text-sm font-semibold text-primary-dark hover:bg-primary-lightest">Clear sub-trades</button>}
        </fieldset>
      )}
    </div>
  );
}

function FilterFields({ cfg, f, set, stacked }: { cfg: ConfigResponse; f: Filters; set: (p: Partial<Filters>) => void; stacked?: boolean }) {
  const subOptions = (f.category ? cfg.categories.filter((c) => c.slug === f.category) : cfg.categories).flatMap((c) => c.subTrades);
  const wrap = stacked ? 'flex flex-col gap-1.5' : 'flex min-w-0 flex-col gap-1';
  const lbl = 'text-xs font-semibold text-body';
  const sfx = stacked ? 'sheet' : 'inline';
  return (
    <>
      <div className={wrap}>
        <label htmlFor={`district-${sfx}`} className={lbl}>District</label>
        <Select id={`district-${sfx}`} value={f.district} onChange={(e) => set({ district: e.target.value })}>
          <option value="">All districts</option>
          {cfg.districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </Select>
      </div>
      <div className={wrap}>
        <label htmlFor={`category-${sfx}`} className={lbl}>Category</label>
        <Select id={`category-${sfx}`} value={f.category} onChange={(e) => {
          const category = e.target.value;
          const allowed = new Set((category ? cfg.categories.filter((c) => c.slug === category) : cfg.categories).flatMap((c) => c.subTrades.map((s) => s.slug)));
          set({ category, subTrades: f.subTrades.filter((s) => allowed.has(s)) });
        }}>
          <option value="">All categories</option>
          {cfg.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </Select>
      </div>
      <div className={wrap}>
        <span className={lbl} id={`sub-${sfx}`}>Sub-trade</span>
        <SubTradePicker options={subOptions} value={f.subTrades} onChange={(subTrades) => set({ subTrades })} />
      </div>
    </>
  );
}

export function SortSelect({ cfg, value, onChange, fitAvailable }: { cfg: ConfigResponse; value: string; onChange: (v: string) => void; fitAvailable: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown aria-hidden className="size-4 shrink-0 text-body/70" />
      <label htmlFor="sort" className="shrink-0 whitespace-nowrap text-sm font-semibold text-body">Sort by</label>
      <Select id="sort" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 min-w-0 flex-1 text-sm sm:w-auto sm:flex-none">
        {cfg.sortOptions.map((o) => (
          <option key={o.value} value={o.value} disabled={o.value === 'fit' && !fitAvailable}>
            {o.label}{o.value === 'fit' && !fitAvailable ? ' (save preferences first)' : ''}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function AdvancedFilters({ cfg, f, set, activeCount }: { cfg: ConfigResponse; f: Filters; set: (p: Partial<Filters>) => void; activeCount: number }) {
  const [sheet, setSheet] = useState(false);
  return (
    <>
      {/* Desktop / tablet: inline filter row */}
      <div data-tour="advanced-filters" className="hidden grid-cols-3 gap-3 rounded-2xl border border-line bg-white p-4 md:grid">
        <FilterFields cfg={cfg} f={f} set={set} />
      </div>
      {/* Mobile: filters open in a bottom sheet */}
      <div data-tour="advanced-filters" className="md:hidden">
        <Button variant="secondary" fullWidth leadingIcon={<SlidersHorizontal aria-hidden className="size-4" />} onClick={() => setSheet(true)}>
          Filters{activeCount ? ` (${activeCount})` : ''}: district, category, sub-trade
        </Button>
      </div>
      <Dialog sheet open={sheet} onClose={() => setSheet(false)} title="Filter tenders">
        <div className="flex flex-col gap-4">
          <FilterFields cfg={cfg} f={f} set={set} stacked />
          <Button size="lg" fullWidth leadingIcon={<Funnel aria-hidden className="size-4" />} onClick={() => setSheet(false)}>Show results</Button>
        </div>
      </Dialog>
    </>
  );
}
