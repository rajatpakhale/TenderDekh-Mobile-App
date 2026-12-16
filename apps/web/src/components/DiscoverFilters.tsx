'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpDown, CalendarDays, CalendarRange, Check, ChevronDown, Funnel, IndianRupee, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatInr } from '@tenderdekho/shared';
import type { ConfigResponse } from '@tenderdekho/shared';
import { Button } from './ui/Button';
import { Chip } from './ui/Chip';
import { Dialog } from './ui/Dialog';
import { Select } from './ui/Field';
import { cn } from './ui/cn';

export interface Filters { q: string; quick: string; district: string; category: string; subTrades: string[]; sort: string; value: string }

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
        className="h-14 w-full rounded-full border border-white bg-white pl-12 pr-12 text-base text-title shadow-[0_8px_24px_-10px_rgb(11_21_40/0.18)] placeholder:text-label focus:border-primary"
      />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => { setText(''); onChange(''); }} className="absolute right-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-body hover:bg-primary-lightest">
          <X aria-hidden className="size-5" />
        </button>
      )}
    </form>
  );
}

const quickMeta: Record<string, { icon: React.ReactNode; tint: string; hint: string }> = {
  today: { icon: <CalendarDays aria-hidden className="size-5" />, tint: 'bg-primary-lighter text-primary-dark', hint: 'Published today' },
  '7d': { icon: <CalendarRange aria-hidden className="size-5" />, tint: 'bg-secondary-lighter text-secondary-dark', hint: 'Past week' },
  high: { icon: <IndianRupee aria-hidden className="size-5" />, tint: 'bg-tertiary-lightest text-tertiary-dark', hint: 'Big-ticket work' },
};

/** Quick filters as tiles (layout language): tinted round icon, label, selected tile turns tinted. */
export function QuickFilters({ cfg, value, onChange }: { cfg: ConfigResponse; value: string; onChange: (v: string) => void }) {
  return (
    <div data-tour="quick-filters" role="group" aria-label="Quick filters" className="grid grid-cols-3 gap-2.5 sm:gap-3">
      {cfg.quickFilters.map((q) => {
        const m = quickMeta[q.value]!;
        const on = value === q.value;
        return (
          <button key={q.value} type="button" aria-pressed={on} aria-describedby={`quick-hint-${q.value}`} onClick={() => onChange(on ? '' : q.value)}
            className={cn('flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl border p-3 text-center transition-colors sm:min-h-0 sm:flex-row sm:justify-start sm:text-left',
              on ? 'border-primary bg-primary-lighter' : 'card border-transparent hover:bg-primary-lightest')}>
            <span className={cn('icon-tile size-11', on ? 'bg-title text-white' : m.tint)}>{on ? <Check aria-hidden className="size-5" /> : m.icon}</span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold leading-tight text-title sm:text-sm">{q.label}</span>
              <span id={`quick-hint-${q.value}`} aria-hidden className="hidden text-xs text-body sm:block">{m.hint}</span>
            </span>
          </button>
        );
      })}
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
        className={cn('flex h-12 w-full items-center justify-between gap-2 rounded-2xl border bg-white px-4 text-left text-base text-title disabled:text-label', value.length ? 'border-primary' : 'border-primary-lighter')}>
        <span className="truncate">{options.length ? label : 'No sub-trades'}</span><ChevronDown aria-hidden className="size-4 shrink-0" />
      </button>
      {open && (
        <fieldset className="card absolute left-0 top-14 z-20 w-64 p-2">
          <legend className="sr-only">Sub-trades</legend>
          {options.map((o) => (
            <label key={o.slug} className="flex h-11 cursor-pointer items-center gap-3 rounded-full px-3 text-sm hover:bg-primary-lightest">
              <input type="checkbox" className="size-4 accent-[#1B60E0]" checked={value.includes(o.slug)} onChange={(e) => onChange(e.target.checked ? [...value, o.slug] : value.filter((v) => v !== o.slug))} />
              {o.name}
            </label>
          ))}
          {value.length > 0 && <button type="button" onClick={() => onChange([])} className="mt-1 h-11 w-full rounded-full text-sm font-semibold text-primary-dark hover:bg-primary-lightest">Clear sub-trades</button>}
        </fieldset>
      )}
    </div>
  );
}

export interface ValueRange { min: number | null; max: number | null }
export const rangeLabel = (r: ValueRange) => r.min != null && r.max != null ? `${formatInr(r.min)} – ${formatInr(r.max)}` : r.min != null ? `${formatInr(r.min)}+` : `up to ${formatInr(r.max)}`;

function FilterFields({ cfg, f, set, stacked, myRange }: { cfg: ConfigResponse; f: Filters; set: (p: Partial<Filters>) => void; stacked?: boolean; myRange: ValueRange | null }) {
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
      <div className={wrap}>
        <label htmlFor={`value-${sfx}`} className={lbl}>Tender value</label>
        <Select id={`value-${sfx}`} value={f.value === 'mine' && myRange ? 'mine' : ''} onChange={(e) => set({ value: e.target.value })}>
          <option value="">Any value</option>
          <option value="mine" disabled={!myRange}>{myRange ? `My range: ${rangeLabel(myRange)}` : 'My range (set it in Profile)'}</option>
        </Select>
      </div>
    </>
  );
}

export function SortSelect({ cfg, value, onChange, fitAvailable }: { cfg: ConfigResponse; value: string; onChange: (v: string) => void; fitAvailable: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown aria-hidden className="size-4 shrink-0 text-body/70" />
      <label htmlFor="sort" className="shrink-0 whitespace-nowrap text-sm font-semibold text-body">Sort by</label>
      <Select id="sort" value={value} onChange={(e) => onChange(e.target.value)} className="h-11 min-w-0 flex-1 rounded-full text-sm sm:w-auto sm:flex-none">
        {cfg.sortOptions.map((o) => (
          <option key={o.value} value={o.value} disabled={o.value === 'fit' && !fitAvailable}>
            {o.label}{o.value === 'fit' && !fitAvailable ? ' (save preferences first)' : ''}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function AdvancedFilters({ cfg, f, set, activeCount, myRange }: { cfg: ConfigResponse; f: Filters; set: (p: Partial<Filters>) => void; activeCount: number; myRange: ValueRange | null }) {
  const [sheet, setSheet] = useState(false);
  return (
    <>
      {/* Desktop / tablet: inline filter row */}
      <div data-tour="advanced-filters" className="card hidden grid-cols-2 gap-3 p-4 md:grid xl:grid-cols-4">
        <FilterFields cfg={cfg} f={f} set={set} myRange={myRange} />
      </div>
      {/* Mobile: filters open in a bottom sheet */}
      <div data-tour="advanced-filters" className="md:hidden">
        <Button variant="secondary" fullWidth leadingIcon={<SlidersHorizontal aria-hidden className="size-4" />} onClick={() => setSheet(true)}>
          Filters{activeCount ? ` (${activeCount})` : ''}: district, category, sub-trade, value
        </Button>
      </div>
      <Dialog sheet open={sheet} onClose={() => setSheet(false)} title="Filter tenders">
        <div className="flex flex-col gap-4">
          <FilterFields cfg={cfg} f={f} set={set} stacked myRange={myRange} />
          <Button size="lg" fullWidth leadingIcon={<Funnel aria-hidden className="size-4" />} onClick={() => setSheet(false)}>Show results</Button>
        </div>
      </Dialog>
    </>
  );
}
