/**
 * Demo-only router. Artifact pages can only carry a plain "#name" in their URL, so routes map to
 * hash names (#discover, #tender-dev-fix-0001). Query strings (filters) live in memory.
 */
import { useSyncExternalStore } from 'react';

export interface Loc { path: string; search: string }

const NAMES: Record<string, string> = {
  '/': 'welcome', '/onboarding': 'onboarding', '/discover': 'discover', '/tracked': 'tracked',
  '/pipeline': 'pipeline', '/alerts': 'alerts', '/profile': 'profile',
};

function toName(path: string) {
  if (path.startsWith('/tenders/')) return `tender-${path.slice('/tenders/'.length)}`;
  return NAMES[path] ?? 'discover';
}
function fromHash(): Loc {
  const h = typeof location === 'undefined' ? '' : decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('tender-')) return { path: `/tenders/${h.slice(7)}`, search: '' };
  const path = Object.entries(NAMES).find(([, n]) => n === h)?.[0] ?? '/';
  return { path, search: '' };
}

let loc: Loc = fromHash();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function navigate(href: string, opts: { replace?: boolean; scroll?: boolean } = {}) {
  const [p, q = ''] = href.split('?');
  const next = { path: p || loc.path, search: q };
  const changedPath = next.path !== loc.path;
  loc = next;
  const name = `#${toName(next.path)}`;
  try {
    if (location.hash !== name) {
      if (opts.replace) history.replaceState(null, '', name);
      else history.pushState(null, '', name);
    }
  } catch { /* sandboxed: in-memory routing still works */ }
  emit();
  if (changedPath && opts.scroll !== false) window.scrollTo(0, 0);
}

if (typeof window !== 'undefined') {
  const sync = () => {
    const n = fromHash();
    if (n.path !== loc.path) { loc = n; emit(); window.scrollTo(0, 0); }
  };
  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useLoc = () => useSyncExternalStore(subscribe, () => loc, () => loc);
export const hrefFor = (href: string) => `#${toName(href.split('?')[0] || '/')}`;
