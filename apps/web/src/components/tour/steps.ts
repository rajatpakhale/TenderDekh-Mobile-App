export interface TourStep {
  id: string;
  /** Value of the data-tour attribute on the real DOM element to highlight. */
  target: string;
  title: string;
  body: string;
  /** Shown when the target can't be found (e.g. no tender cards in the current results). */
  missingNote?: string;
  /** Show the card centred over the target region instead of spotlighting it. */
  centered?: boolean;
}

export const TOUR_VERSION = 1;

export const TOUR_STEPS: TourStep[] = [
  { id: 'welcome', target: 'discover-heading', title: 'Welcome to TenderDekho!', body: 'Your workspace to discover government tenders, find relevant opportunities and manage your bid pipeline.' },
  { id: 'search', target: 'search', title: 'Find tenders faster', body: 'Search using tender title, department, location or tender ID to find specific opportunities.' },
  { id: 'quick-filters', target: 'quick-filters', title: 'Shortlist opportunities quickly', body: 'Use quick filters to find recently opened tenders, opportunities from the last seven days and high-value tenders.' },
  { id: 'advanced-filters', target: 'advanced-filters', title: 'Make your search more relevant', body: 'Narrow down opportunities based on your preferred district, category and type of work.' },
  { id: 'tender-card', target: 'tender-card', title: 'Understand each opportunity', body: 'Review the department, tender value, EMD and closing date before opening a tender.', missingNote: 'No tender cards are showing for your current filters, so there is nothing to highlight here.' },
  { id: 'match', target: 'match-indicator', title: 'See how relevant a tender is', body: 'This indicator shows how a tender matches your saved preferences. It does not confirm official eligibility.', missingNote: 'Preference matches appear on tender cards once you are signed in and have saved your work preferences.' },
  { id: 'track', target: 'track-action', title: 'Save opportunities for later', body: 'Track tenders you want to revisit. Your tracked opportunities will be available in the Tracked section.', missingNote: 'The Track button appears on each tender card.' },
  { id: 'pipeline', target: 'nav-pipeline', title: 'Manage your opportunities', body: 'Add tenders to your bid pipeline and manage the opportunities you are considering. The current pipeline starts with the Shortlisted stage.' },
  { id: 'alerts', target: 'nav-alerts', title: 'Stay informed', body: 'Check important tender updates, including closing-soon reminders and corrigenda.' },
  { id: 'finish', target: 'discover-main', title: "You're ready to explore!", body: "You're all set. Start discovering relevant opportunities across Maharashtra.", centered: true },
];
