import type { Dict } from '@/i18n/en';

export const TOUR_VERSION = 1;

/** Target ids are attached to real components with useTourTarget(id). `fallback` is used when a target isn't rendered. */
export interface TourStep { key: keyof Dict['tour']['steps']; target?: string; fallback?: string; inScroll?: boolean }

export const TOUR_STEPS: TourStep[] = [
  { key: 'welcome' },
  { key: 'search', target: 'home-search', inScroll: true },
  { key: 'categories', target: 'home-categories', inScroll: true },
  { key: 'card', target: 'home-first-card', inScroll: true },
  { key: 'match', target: 'home-first-match', fallback: 'home-first-card', inScroll: true },
  { key: 'bookmark', target: 'home-first-bookmark', fallback: 'home-first-card', inScroll: true },
  { key: 'pipeline', target: 'tab-profile' }, // Saved tenders live inside Profile
  { key: 'alerts', target: 'header-bell' },
  { key: 'done' },
];
