'use client';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useMe, useUpdateMe } from '@/lib/queries';
import { useToast } from '../ui/Toast';
import { cn } from '../ui/cn';
import { TOUR_STEPS, TOUR_VERSION } from './steps';

/*
 * Guided first-time tour.
 *
 * - Targets are real DOM elements marked with data-tour="…"; positions are measured, never hardcoded,
 *   and recomputed on resize, scroll and element resize.
 * - Completion/skip is stored in user_preferences.ui.tour via PATCH /api/me (follows the user across
 *   devices). localStorage is a fallback for guests and for when that request fails; it is per-browser
 *   only, so a guest — or a failed save — may see the autostart again on another device.
 * - The in-progress step is kept in sessionStorage so a refresh or leaving Discover resumes, not restarts.
 */

const LOCAL_KEY = `td_tour_v${TOUR_VERSION}`;
const STEP_KEY = 'td_tour_step';
const AUTOSTART_KEY = 'td_tour_autostarted';
const PAD = 8;
const MARGIN = 12;

interface TourCtx { start: (opts?: { fromBeginning?: boolean }) => void; active: boolean }
const Ctx = createContext<TourCtx>({ start: () => {}, active: false });
export const useTour = () => useContext(Ctx);

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function findTarget(name: string): HTMLElement | null {
  const els = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`);
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}

/** Visible viewport, excluding the sticky top bar and the mobile bottom nav. */
function safeArea() {
  const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const bottomNav = document.querySelector('nav[aria-label="Main"].fixed');
  const bottom = bottomNav && bottomNav.getBoundingClientRect().height > 0 ? bottomNav.getBoundingClientRect().top : window.innerHeight;
  return { top, bottom };
}

function isFixed(el: HTMLElement) {
  for (let n: HTMLElement | null = el; n; n = n.parentElement) {
    const p = getComputedStyle(n).position;
    if (p === 'fixed' || p === 'sticky') return true;
  }
  return false;
}

export function GuidedTourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const toast = useToast();
  const [index, setIndex] = useState<number | null>(null);
  const active = index !== null;

  const start = useCallback((opts?: { fromBeginning?: boolean }) => {
    const saved = Number(sessionStorage.getItem(STEP_KEY));
    const from = !opts?.fromBeginning && saved > 0 && saved < TOUR_STEPS.length ? saved : 0;
    if (pathname !== '/discover') router.push('/discover');
    setIndex(from);
  }, [pathname, router]);

  const persist = useCallback((status: 'completed' | 'skipped') => {
    const state = { status, version: TOUR_VERSION, at: new Date().toISOString() };
    localStorage.setItem(LOCAL_KEY, status);
    sessionStorage.removeItem(STEP_KEY);
    if (me) update.mutate({ ui: { tour: state } }, { onError: () => toast('Tour finished, but we could not save that to your account. It may show again on another device.', 'info') });
  }, [me, update, toast]);

  const close = useCallback((status: 'completed' | 'skipped') => {
    setIndex(null);
    persist(status);
    if (status === 'completed') {
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      setTimeout(() => document.querySelector<HTMLInputElement>('[data-tour="search"] input')?.focus({ preventScroll: true }), 50);
    } else {
      toast('Tour skipped. You can replay it any time from “Take a tour”.', 'info');
    }
  }, [persist, toast]);

  // Autostart: signed in, onboarding complete, tour never completed/skipped, on Discover, once per session.
  useEffect(() => {
    if (active || !me || pathname !== '/discover') return;
    if (!me.user.onboardingComplete || me.preferences.ui.tour) return;
    if (localStorage.getItem(LOCAL_KEY) || sessionStorage.getItem(AUTOSTART_KEY)) return;
    sessionStorage.setItem(AUTOSTART_KEY, '1');
    const saved = Number(sessionStorage.getItem(STEP_KEY));
    setIndex(saved > 0 && saved < TOUR_STEPS.length ? saved : 0);
  }, [me, pathname, active]);

  // Leaving Discover mid-tour pauses it; "Take a tour" resumes from the same step.
  useEffect(() => {
    if (active && pathname !== '/discover') {
      const t = setTimeout(() => {
        if (window.location.pathname !== '/discover') {
          setIndex(null);
          toast('Tour paused. Choose “Take a tour” to pick up where you left off.', 'info');
        }
      }, 400);
      return () => clearTimeout(t);
    }
  }, [active, pathname, toast]);

  useEffect(() => {
    if (index !== null) sessionStorage.setItem(STEP_KEY, String(index));
  }, [index]);

  return (
    <Ctx.Provider value={{ start, active }}>
      {children}
      {index !== null && pathname === '/discover' && (
        <TourOverlay
          index={index}
          onNext={() => (index + 1 >= TOUR_STEPS.length ? close('completed') : setIndex(index + 1))}
          onBack={() => setIndex(Math.max(0, index - 1))}
          onSkip={() => close('skipped')}
          onFinish={() => close('completed')}
        />
      )}
    </Ctx.Provider>
  );
}

interface Rect { top: number; left: number; width: number; height: number }

function TourOverlay({ index, onNext, onBack, onSkip, onFinish }: { index: number; onNext: () => void; onBack: () => void; onSkip: () => void; onFinish: () => void }) {
  const step = TOUR_STEPS[index]!;
  const total = TOUR_STEPS.length;
  const isLast = index === total - 1;
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [missing, setMissing] = useState(false);
  const [ready, setReady] = useState(false);
  const [spot, setSpot] = useState<Rect | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  // 1. Locate the target (waiting for data to render), then scroll it into view.
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setMissing(false);
    setTarget(null);
    const started = Date.now();
    const look = () => {
      if (cancelled) return;
      const el = findTarget(step.target);
      if (!el && Date.now() - started < 2500) return void setTimeout(look, 100);
      if (!el) { setMissing(true); setReady(true); return; }
      setTarget(el);
      const r = el.getBoundingClientRect();
      const { top, bottom } = safeArea();
      const fits = r.top >= top + PAD && r.bottom <= bottom - PAD;
      if (!fits && !isFixed(el) && !step.centered) {
        const behavior = reducedMotion() ? 'auto' : 'smooth';
        // Tall targets (a tender card on a phone) go to the top of the visible area so the
        // tooltip can sit below the part that matters; others are centred.
        if (r.height > (bottom - top) * 0.55) window.scrollTo({ top: window.scrollY + r.top - top - PAD * 2, behavior });
        else el.scrollIntoView({ block: 'center', behavior });
        // Wait until scrolling settles (rect stable for 3 frames, max 700 ms).
        let last = -1; let stable = 0; const t0 = Date.now();
        const settle = () => {
          if (cancelled) return;
          const y = el.getBoundingClientRect().top;
          stable = Math.abs(y - last) < 0.5 ? stable + 1 : 0;
          last = y;
          if (stable >= 3 || Date.now() - t0 > 700) setReady(true);
          else requestAnimationFrame(settle);
        };
        requestAnimationFrame(settle);
      } else {
        setReady(true);
      }
    };
    look();
    return () => { cancelled = true; };
  }, [step.target, step.centered]);

  // 2. Measure and place the spotlight + card; keep them in sync with the layout.
  const layout = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(360, vw - MARGIN * 2);
    const ch = card.offsetHeight;
    const center = () => setPos({ width, left: (vw - width) / 2, top: Math.max(MARGIN, (vh - ch) / 2) });

    if (!target || missing || step.centered) { setSpot(null); return center(); }
    const r = target.getBoundingClientRect();
    const s = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
    setSpot(s);

    const gap = 12;
    const clampX = (x: number) => Math.min(Math.max(MARGIN, x), vw - width - MARGIN);
    const clampY = (y: number) => Math.min(Math.max(MARGIN, y), vh - ch - MARGIN);
    const below = s.top + s.height + gap;
    const above = s.top - gap - ch;
    if (below + ch <= vh - MARGIN) return setPos({ width, top: below, left: clampX(s.left + s.width / 2 - width / 2) });
    if (above >= MARGIN) return setPos({ width, top: above, left: clampX(s.left + s.width / 2 - width / 2) });
    const right = s.left + s.width + gap;
    if (right + width <= vw - MARGIN) return setPos({ width, left: right, top: clampY(s.top + s.height / 2 - ch / 2) });
    const left = s.left - gap - width;
    if (left >= MARGIN) return setPos({ width, left, top: clampY(s.top + s.height / 2 - ch / 2) });
    // Target is taller than the space left (e.g. a tender card on a phone): pin the tooltip to the
    // bottom and clip the spotlight to the visible part above it, so the two never overlap.
    const pinnedTop = vh - ch - MARGIN;
    setSpot({ ...s, height: Math.max(48, pinnedTop - gap - s.top) });
    setPos({ width, left: clampX((vw - width) / 2), top: pinnedTop });
  }, [target, missing, step.centered]);

  useLayoutEffect(() => {
    if (!ready) return;
    layout();
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    const ro = new ResizeObserver(schedule);
    if (target) ro.observe(target);
    if (cardRef.current) ro.observe(cardRef.current);
    return () => { window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule, true); ro.disconnect(); cancelAnimationFrame(raf); };
  }, [ready, layout, target]);

  // 3. Focus management: move focus into the card on each step; restore it when the tour closes.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => { if (ready && pos) primaryRef.current?.focus({ preventScroll: true }); }, [ready, index, pos === null]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onSkip(); }
    if (e.key === 'Tab') {
      const f = cardRef.current?.querySelectorAll<HTMLElement>('button');
      if (!f?.length) return;
      const first = f[0]!; const last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  const visible = ready && pos;
  return (
    <div className="fixed inset-0 z-[70]" onKeyDown={onKeyDown}>
      {/* Click shield: keeps the page underneath from reacting while the tour is open. Skip and Esc always work. */}
      <div className={cn('absolute inset-0 transition-colors duration-200', spot ? 'bg-transparent' : 'bg-title/55')} aria-hidden />
      {spot && (
        <div
          aria-hidden
          className="pointer-events-none fixed rounded-xl ring-2 ring-primary-highlight transition-all duration-200 ease-out"
          style={{ ...spot, boxShadow: '0 0 0 9999px rgba(11, 21, 40, 0.55)' }}
        />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className={cn('fixed rounded-2xl border border-line bg-white p-5 shadow-2xl transition-[top,left,opacity] duration-200 ease-out', visible ? 'opacity-100' : 'opacity-0')}
        style={pos ?? { top: -9999, left: 0, width: 'min(360px, calc(100vw - 24px))' }}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark" aria-live="polite">Step {index + 1} of {total}</p>
          {!isLast && (
            <button type="button" onClick={onSkip} aria-label="Skip tour" className="-mr-2 -mt-2 inline-flex size-10 items-center justify-center rounded-lg text-body hover:bg-primary-lightest">
              <X aria-hidden className="size-5" />
            </button>
          )}
        </div>
        <div className="mt-1 flex gap-1" aria-hidden>
          {TOUR_STEPS.map((s, i) => <span key={s.id} className={cn('h-1 flex-1 rounded-full', i <= index ? 'bg-primary' : 'bg-primary-lighter')} />)}
        </div>
        <h2 id="tour-title" className="mt-4 text-lg font-bold text-title">{step.title}</h2>
        <p id="tour-body" className="mt-1.5 text-sm leading-relaxed">
          {step.body}
          {missing && step.missingNote && <span className="mt-2 block rounded-lg bg-primary-lightest p-2.5 text-xs">{step.missingNote}</span>}
        </p>
        <div className="mt-5 flex items-center gap-2">
          {index === 0 ? (
            <button type="button" onClick={onSkip} className="h-10 rounded-lg px-3 text-sm font-semibold text-primary-dark hover:bg-primary-lightest">Skip Tour</button>
          ) : !isLast ? (
            <button type="button" onClick={onBack} className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary-dark hover:bg-primary-lightest">
              <ArrowLeft aria-hidden className="size-4" />Back
            </button>
          ) : null}
          <button
            ref={primaryRef}
            type="button"
            onClick={isLast ? onFinish : onNext}
            className={cn('ml-auto inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark', isLast && 'w-full justify-center')}
          >
            {isLast ? 'Start Exploring' : 'Next'}
            {!isLast && <ArrowRight aria-hidden className="size-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
