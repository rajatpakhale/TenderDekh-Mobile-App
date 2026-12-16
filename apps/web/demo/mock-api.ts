/**
 * DEMO-ONLY stand-in for the TenderDekho REST API, used by the static artifact build.
 * Implements the same routes as services/api over the labelled dev fixtures, in memory,
 * persisting the demo user's own state (profile, tracked, pipeline) to localStorage.
 * It mirrors the server's rules (validation via the shared Zod schemas, the provisional
 * preference-match formula, alert windows); the real app never uses this file.
 */
import {
  CATEGORIES, CONTRACT_BANDS, DISTRICTS, FIRM_TYPES, LANGUAGES, TURNOVER_BANDS, VALUE_STEPS, emptyBusinessProfile, EXPERIENCE_BANDS, HIGH_VALUE_THRESHOLD, PIPELINE_STAGES, QUICK_FILTERS, SORT_OPTIONS,
  tenderQuerySchema, updateMeSchema,
  type AlertItem, type ConfigResponse, type MeResponse, type PreferenceMatch, type TenderDetail, type TenderStatus, type TenderSummary,
} from '@tenderdekho/shared';
import { D, at, fixtures } from '../../../services/api/src/dev-fixtures';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public issues?: { path: (string | number)[]; message: string }[]) {
    super(message);
  }
}
export class NetworkError extends Error {}
export const isUnauthenticated = (e: unknown) => e instanceof ApiError && e.status === 401;

const CLOSING_SOON_DAYS = 3;
const CORRIGENDUM_DAYS = 14;
const WEIGHTS = { category: 50, district: 30, subTrade: 20 };

// ------------------------------------------------------------------ tenders (generated relative to now)
interface Row {
  id: string; sourceId: string; nit: string; title: string; authority: string; department: string | null; district: string;
  location: string | null; category: string; subTrades: string[]; value: number | null; emd: number | null; fee: number | null;
  published: Date; closing: Date; opening: Date; sourceStatus: string | null; eligibility: string | null; msme: boolean | null;
  corrCount: number; corrAt: Date | null; corrNote: string | null; docs: [string, boolean][]; items: [string, number, string][];
}
const ROWS: Row[] = fixtures.map((f, i) => {
  const n = String(i + 1).padStart(4, '0');
  return {
    id: `dev-fix-${n}`, sourceId: `DEV-FIX-${n}`, nit: `DEV-FIX-${n}/NIT`, title: f.title, authority: f.authority, department: f.department ?? null,
    district: f.district, location: f.location ?? null, category: f.category, subTrades: f.subTrades, value: f.value ?? null, emd: f.emd ?? null,
    fee: f.fee ?? null, published: at(-f.publishedAgo), closing: at(f.closesIn), opening: at(f.closesIn + 2 * D), sourceStatus: f.sourceStatus ?? null,
    eligibility: f.eligibility ?? null, msme: f.msme ?? null, corrCount: f.corrigendum ? 1 : 0, corrAt: f.corrigendum ? at(-f.corrigendum.ago) : null,
    corrNote: f.corrigendum?.note ?? null, docs: f.docs ?? [], items: f.items ?? [],
  };
});

function status(r: Row): TenderStatus {
  const s = r.sourceStatus?.toLowerCase();
  if (s === 'cancelled' || s === 'withdrawn') return 'cancelled';
  const diff = r.closing.getTime() - Date.now();
  if (diff < 0) return 'closed';
  return diff <= CLOSING_SOON_DAYS * D ? 'closing_soon' : 'open';
}

// ------------------------------------------------------------------ persisted demo state
interface TrackRow { inPipeline: boolean; trackedAt: string; pipelineAddedAt: string | null }
interface State {
  signedIn: boolean;
  user: MeResponse['user'] | null;
  prefs: MeResponse['preferences'];
  business: MeResponse['business'];
  tracked: Record<string, TrackRow>;
}
const KEY = 'td_demo_state_v1';
const blank = (): State => ({
  signedIn: false, user: null, tracked: {}, business: emptyBusinessProfile(),
  prefs: { categories: [], subTrades: [], districts: [], alerts: { closingSoon: true, corrigendum: true, whatsappDigest: false }, ui: {} },
});
let state: State = (() => {
  try { const raw = localStorage.getItem(KEY); return raw ? { ...blank(), ...JSON.parse(raw) } : blank(); } catch { return blank(); }
})();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable: state lasts for this visit */ } };
export function resetDemo() { state = blank(); try { localStorage.removeItem(KEY); localStorage.removeItem('td_tour_v1'); sessionStorage.clear(); } catch { /* ignore */ } }

const requireUser = () => {
  if (!state.signedIn || !state.user) throw new ApiError(401, 'unauthenticated', 'Sign in to use this feature.');
  return state.user;
};

// ------------------------------------------------------------------ mapping
function matchFor(r: Row): PreferenceMatch | null {
  if (!state.signedIn || !state.user) return null;
  const cats = state.prefs.categories;
  const dists = [...new Set([state.user.district, ...state.prefs.districts].filter(Boolean) as string[])];
  const subs = state.prefs.subTrades;
  if (!cats.length && !dists.length && !subs.length) return null;
  const mc = cats.includes(r.category), md = dists.includes(r.district), ms = r.subTrades.some((s) => subs.includes(s));
  const avail = (cats.length ? WEIGHTS.category : 0) + (dists.length ? WEIGHTS.district : 0) + (subs.length ? WEIGHTS.subTrade : 0);
  const earned = (mc ? WEIGHTS.category : 0) + (md ? WEIGHTS.district : 0) + (ms ? WEIGHTS.subTrade : 0);
  const catName = CATEGORIES.find((c) => c.slug === r.category)?.name ?? r.category;
  const distName = DISTRICTS.find((d) => d.slug === r.district)?.name ?? r.district;
  const criteria: PreferenceMatch['criteria'] = [];
  if (cats.length) criteria.push({ key: 'category', matched: mc, label: mc ? `${catName} is one of your categories` : 'Category is not one of yours' });
  if (dists.length) criteria.push({ key: 'district', matched: md, label: md ? `In ${distName}, a district you chose` : 'Outside your chosen districts' });
  if (subs.length) criteria.push({ key: 'subTrade', matched: ms, label: ms ? 'Matches one of your sub-trades' : 'No matching sub-trade' });
  return { score: Math.round((100 * earned) / avail), criteria };
}

function summary(r: Row): TenderSummary {
  const t = state.signedIn ? state.tracked[r.id] : undefined;
  return {
    id: r.id, sourcePortal: 'dev-fixture', sourceId: r.sourceId, nitNumber: r.nit, title: r.title, authority: r.authority, department: r.department,
    district: r.district, location: r.location, category: r.category, subTrades: r.subTrades, estimatedValue: r.value, emd: r.emd,
    publishedAt: r.published.toISOString(), closingAt: r.closing.toISOString(), status: status(r), corrigendumCount: r.corrCount,
    isDevFixture: true, match: matchFor(r), tracked: !!t, inPipeline: !!t?.inPipeline,
  };
}

function detail(r: Row): TenderDetail {
  const s = summary(r);
  return {
    ...s, tenderFee: r.fee, openingAt: r.opening.toISOString(),
    milestones: [
      { label: 'Published', at: r.published.toISOString() },
      { label: 'Bid submission closes', at: r.closing.toISOString() },
      { label: 'Technical bid opening', at: r.opening.toISOString() },
    ],
    sourceStatus: r.sourceStatus, sourceUrl: null, description: null, eligibilitySummary: r.eligibility, msmeExemption: r.msme, startupExemption: null,
    latestCorrigendumAt: r.corrAt?.toISOString() ?? null, latestCorrigendumNote: r.corrNote, detailSyncedAt: null, listSyncedAt: null,
    pipelineStage: s.inPipeline ? 'shortlisted' : null,
    documents: r.docs.map(([name, m], i) => ({ id: `${r.id}-d${i}`, name, docType: null, isMandatory: m, url: null, sizeBytes: null })),
    items: r.items.map(([description, quantity, unit], i) => ({ id: `${r.id}-i${i}`, lineNo: i + 1, description, quantity, unit, estimatedRate: null })),
  };
}

const startOfTodayIST = () => {
  const ist = new Date(Date.now() + 5.5 * 3_600_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 5.5 * 3_600_000);
};
const haystack = (r: Row) => [r.title, r.nit, r.sourceId, r.authority, r.department, r.location, DISTRICTS.find((d) => d.slug === r.district)?.name, r.district]
  .filter(Boolean).join(' ').toLowerCase();

// ------------------------------------------------------------------ routes
type Handler = (m: RegExpMatchArray, q: URLSearchParams, body: unknown) => unknown;
const routes: [string, RegExp, Handler][] = [
  ['GET', /^\/api\/config$/, (): ConfigResponse => ({
    state: 'maharashtra', districts: DISTRICTS, categories: CATEGORIES, quickFilters: [...QUICK_FILTERS], sortOptions: [...SORT_OPTIONS],
    pipelineStages: [...PIPELINE_STAGES], experienceBands: [...EXPERIENCE_BANDS], highValueThreshold: HIGH_VALUE_THRESHOLD,
    auth: { googleClientId: null, demoLoginEnabled: true }, alertWindows: { closingSoonDays: CLOSING_SOON_DAYS, corrigendumLookbackDays: CORRIGENDUM_DAYS },
    business: { firmTypes: [...FIRM_TYPES], turnoverBands: [...TURNOVER_BANDS], contractBands: [...CONTRACT_BANDS], valueSteps: [...VALUE_STEPS], languages: [...LANGUAGES] },
  })],
  ['GET', /^\/api\/sync\/status$/, () => ({ lastSuccessfulListSyncAt: null, recentRuns: [], tenderCount: ROWS.length, devFixtureCount: ROWS.length })],

  ['POST', /^\/api\/auth\/google$/, () => { throw new ApiError(503, 'google_not_configured', 'Google sign-in is not available in this demo.'); }],
  ['POST', /^\/api\/auth\/dev$/, () => {
    state.user ??= { id: 'demo-user', email: 'demo.contractor@tenderdekho.local', fullName: 'Demo Contractor', phone: null, district: null, taluka: null, experienceBand: null, onboardingComplete: false, isDemo: true };
    state.signedIn = true; save();
    return { onboardingComplete: state.user.onboardingComplete };
  }],
  ['POST', /^\/api\/auth\/logout$/, () => { state.signedIn = false; save(); return { ok: true }; }],

  ['GET', /^\/api\/me$/, () => me()],
  ['PATCH', /^\/api\/me$/, (_m, _q, body) => {
    const user = requireUser();
    const p = updateMeSchema.safeParse(body);
    if (!p.success) throw new ApiError(400, 'validation_failed', 'Some fields need attention.', p.error.issues as any);
    const b = p.data;
    if (b.fullName !== undefined) user.fullName = b.fullName;
    if (b.phone !== undefined) user.phone = b.phone || null;
    if (b.district !== undefined) user.district = b.district;
    if (b.taluka !== undefined) user.taluka = b.taluka || null;
    if (b.experienceBand !== undefined) user.experienceBand = b.experienceBand;
    if (b.onboardingComplete !== undefined) user.onboardingComplete = b.onboardingComplete;
    if (b.categories !== undefined) state.prefs.categories = b.categories;
    if (b.subTrades !== undefined) state.prefs.subTrades = b.subTrades;
    if (b.districts !== undefined) state.prefs.districts = b.districts;
    if (b.alerts !== undefined) state.prefs.alerts = b.alerts;
    if (b.ui !== undefined) state.prefs.ui = { ...state.prefs.ui, ...b.ui };
    if (b.business !== undefined) {
      const next = { ...state.business } as Record<string, unknown>;
      for (const [k, v] of Object.entries(b.business)) next[k] = v === '' ? null : v;
      const n = next as unknown as MeResponse['business'];
      if (n.preferredValueMin != null && n.preferredValueMax != null && n.preferredValueMin > n.preferredValueMax) {
        throw new ApiError(400, 'validation_failed', 'Some fields need attention.', [{ path: ['business', 'preferredValueMax'], message: 'The maximum must be higher than the minimum.' }]);
      }
      if (b.business.whatsappConsent !== undefined && b.business.whatsappConsent !== state.business.whatsappConsent) {
        n.whatsappConsentAt = b.business.whatsappConsent ? new Date().toISOString() : null;
      }
      state.business = n;
    }
    save();
    return me();
  }],

  ['GET', /^\/api\/tenders$/, (_m, q) => {
    const p = tenderQuerySchema.safeParse(Object.fromEntries(q));
    if (!p.success) throw new ApiError(400, 'invalid_query', 'Invalid filters.');
    const f = p.data;
    const now = Date.now();
    let rows = ROWS.filter((r) => r.closing.getTime() >= now && status(r) !== 'cancelled');
    if (f.q) {
      const ql = f.q.toLowerCase();
      const terms = ql.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
      rows = rows.filter((r) => {
        const h = haystack(r);
        const words = h.split(/[^\p{L}\p{N}]+/u);
        return h.includes(ql) || (terms.length > 0 && terms.every((t) => words.some((w) => w.startsWith(t))));
      });
    }
    if (f.quick === 'today') { const s = startOfTodayIST().getTime(); rows = rows.filter((r) => r.published.getTime() >= s); }
    if (f.quick === '7d') rows = rows.filter((r) => r.published.getTime() >= now - 7 * D);
    if (f.quick === 'high') rows = rows.filter((r) => (r.value ?? 0) >= HIGH_VALUE_THRESHOLD);
    if (f.district) rows = rows.filter((r) => r.district === f.district);
    if (f.category) rows = rows.filter((r) => r.category === f.category);
    if (f.minValue != null) rows = rows.filter((r) => r.value != null && r.value >= f.minValue!);
    if (f.maxValue != null) rows = rows.filter((r) => r.value != null && r.value <= f.maxValue!);
    if (f.subTrades.length) rows = rows.filter((r) => r.subTrades.some((s) => f.subTrades.includes(s)));
    let items = rows.map(summary);
    const by = {
      newest: (a: TenderSummary, b: TenderSummary) => +new Date(b.publishedAt!) - +new Date(a.publishedAt!),
      closing: (a: TenderSummary, b: TenderSummary) => +new Date(a.closingAt!) - +new Date(b.closingAt!),
      value: (a: TenderSummary, b: TenderSummary) => (b.estimatedValue ?? -1) - (a.estimatedValue ?? -1),
      fit: (a: TenderSummary, b: TenderSummary) => (b.match?.score ?? -1) - (a.match?.score ?? -1) || +new Date(a.closingAt!) - +new Date(b.closingAt!),
    }[f.sort];
    items = items.sort(by);
    const start = (f.page - 1) * f.pageSize;
    const page = items.slice(start, start + f.pageSize);
    return { items: page, total: items.length, page: f.page, pageSize: f.pageSize, hasMore: start + page.length < items.length };
  }],
  ['GET', /^\/api\/tenders\/([^/]+)$/, (m) => {
    const r = ROWS.find((x) => x.id === m[1]);
    if (!r) throw new ApiError(404, 'not_found', 'Tender not found.');
    return detail(r);
  }],

  ['GET', /^\/api\/me\/(tracked|pipeline)$/, (m) => {
    requireUser();
    const pipelineOnly = m[1] === 'pipeline';
    const items = Object.entries(state.tracked)
      .filter(([, t]) => !pipelineOnly || t.inPipeline)
      .map(([id, t]) => ({ r: ROWS.find((x) => x.id === id), t }))
      .filter((x): x is { r: Row; t: TrackRow } => !!x.r)
      .sort((a, b) => Number(a.r.closing.getTime() < Date.now()) - Number(b.r.closing.getTime() < Date.now()) || a.r.closing.getTime() - b.r.closing.getTime())
      .map(({ r, t }) => ({ ...summary(r), pipelineStage: t.inPipeline ? 'shortlisted' as const : null, trackedAt: t.trackedAt, pipelineAddedAt: t.pipelineAddedAt }));
    return { items };
  }],
  ['POST', /^\/api\/me\/tracked\/([^/]+)$/, (m) => {
    requireUser();
    const id = m[1]!;
    if (!ROWS.some((r) => r.id === id)) throw new ApiError(404, 'not_found', 'Tender not found.');
    if (state.tracked[id]) { delete state.tracked[id]; save(); return { tracked: false, inPipeline: false }; }
    state.tracked[id] = { inPipeline: false, trackedAt: new Date().toISOString(), pipelineAddedAt: null };
    save();
    return { tracked: true, inPipeline: false };
  }],
  ['POST', /^\/api\/me\/pipeline\/([^/]+)$/, (m) => {
    requireUser();
    const id = m[1]!;
    if (!ROWS.some((r) => r.id === id)) throw new ApiError(404, 'not_found', 'Tender not found.');
    const t = state.tracked[id];
    state.tracked[id] = { inPipeline: true, trackedAt: t?.trackedAt ?? new Date().toISOString(), pipelineAddedAt: t?.pipelineAddedAt ?? new Date().toISOString() };
    save();
    return { tracked: true, inPipeline: true, pipelineStage: 'shortlisted' };
  }],

  ['GET', /^\/api\/alerts$/, () => {
    const now = Date.now();
    const items: AlertItem[] = [];
    for (const r of ROWS) {
      if (status(r) === 'cancelled') continue;
      const tracked = state.signedIn && !!state.tracked[r.id];
      const tender = { id: r.id, title: r.title, authority: r.authority, district: r.district, closingAt: r.closing.toISOString(), isDevFixture: true };
      const c = r.closing.getTime();
      if (c >= now && c <= now + CLOSING_SOON_DAYS * D) items.push({ id: `closing_soon:${r.id}`, type: 'closing_soon', at: r.closing.toISOString(), message: 'Closing soon', tender, tracked });
      if (r.corrAt && r.corrAt.getTime() >= now - CORRIGENDUM_DAYS * D) items.push({ id: `corrigendum:${r.id}`, type: 'corrigendum', at: r.corrAt.toISOString(), message: r.corrNote ?? 'A corrigendum was issued for this tender.', tender, tracked });
    }
    items.sort((a, b) => Number(b.tracked) - Number(a.tracked) || +new Date(a.at) - +new Date(b.at));
    return { items };
  }],
];

function me(): MeResponse {
  const user = requireUser();
  const t = Object.values(state.tracked);
  return { user: { ...user }, preferences: structuredClone(state.prefs), business: structuredClone(state.business), counts: { tracked: t.length, pipeline: t.filter((x) => x.inPipeline).length } };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  await sleep(180 + Math.random() * 160); // let loading states show, as with a real network
  const url = new URL(path, 'https://demo.local');
  const method = (init.method ?? 'GET').toUpperCase();
  for (const [m, re, handler] of routes) {
    if (m !== method) continue;
    const match = url.pathname.match(re);
    if (match) return structuredClone(handler(match, url.searchParams, init.json)) as T;
  }
  throw new ApiError(404, 'not_found', 'Not found.');
}
