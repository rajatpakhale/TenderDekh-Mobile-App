import { CATEGORIES, DISTRICTS, type PreferenceMatch, type TenderSummary } from '@tenderdekho/shared';
import { query } from './db';
import { tenderStatus } from './status';

export interface MatchPrefs {
  categories: string[];
  districts: string[]; // user's home district + any extra preferred districts
  subTrades: string[];
}

/**
 * PROVISIONAL preference-match formula — no formula has been approved (Tender.md §9, §13).
 * Each criterion only counts when the user has set it:
 *   category 50 · district 30 · sub-trade 20, normalised to 0–100.
 * Kept in this one place so it can be changed once the formula is agreed.
 */
export const MATCH_WEIGHTS = { category: 50, district: 30, subTrade: 20 } as const;

export async function loadMatchPrefs(userId: string | null): Promise<MatchPrefs | null> {
  if (!userId) return null;
  const { rows } = await query(
    `SELECT u.district, p.categories, p.sub_trades, p.districts
       FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id WHERE u.id = $1`,
    [userId],
  );
  const r = rows[0];
  if (!r) return null;
  const districts = [...new Set([r.district, ...(r.districts ?? [])].filter(Boolean))];
  const prefs = { categories: r.categories ?? [], districts, subTrades: r.sub_trades ?? [] };
  if (!prefs.categories.length && !prefs.districts.length && !prefs.subTrades.length) return null;
  return prefs;
}

/**
 * SQL fragments computing match flags. Expects params $1 categories, $2 districts, $3 sub-trades
 * and the tender aliased as t.
 */
export const MATCH_SELECT = `
  (t.category = ANY($1::text[]))      AS m_category,
  (t.district = ANY($2::text[]))      AS m_district,
  (t.sub_trades && $3::text[])        AS m_subtrade,
  CASE WHEN (cardinality($1::text[]) + cardinality($2::text[]) + cardinality($3::text[])) = 0 THEN NULL
  ELSE round(100.0 * (
      (CASE WHEN t.category = ANY($1::text[]) THEN ${MATCH_WEIGHTS.category} ELSE 0 END) +
      (CASE WHEN t.district = ANY($2::text[]) THEN ${MATCH_WEIGHTS.district} ELSE 0 END) +
      (CASE WHEN t.sub_trades && $3::text[]  THEN ${MATCH_WEIGHTS.subTrade} ELSE 0 END)
    ) / (
      (CASE WHEN cardinality($1::text[]) > 0 THEN ${MATCH_WEIGHTS.category} ELSE 0 END) +
      (CASE WHEN cardinality($2::text[]) > 0 THEN ${MATCH_WEIGHTS.district} ELSE 0 END) +
      (CASE WHEN cardinality($3::text[]) > 0 THEN ${MATCH_WEIGHTS.subTrade} ELSE 0 END)
    ))
  END AS fit_score`;

const catName = (slug: string | null) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
const districtName = (slug: string | null) => DISTRICTS.find((d) => d.slug === slug)?.name ?? slug;

export function buildMatch(row: any, prefs: MatchPrefs | null): PreferenceMatch | null {
  if (!prefs || row.fit_score == null) return null;
  const criteria: PreferenceMatch['criteria'] = [];
  if (prefs.categories.length)
    criteria.push({ key: 'category', matched: !!row.m_category, label: row.m_category ? `${catName(row.category)} is one of your categories` : 'Category is not one of yours' });
  if (prefs.districts.length)
    criteria.push({ key: 'district', matched: !!row.m_district, label: row.m_district ? `In ${districtName(row.district)}, a district you chose` : 'Outside your chosen districts' });
  if (prefs.subTrades.length)
    criteria.push({ key: 'subTrade', matched: !!row.m_subtrade, label: row.m_subtrade ? 'Matches one of your sub-trades' : 'No matching sub-trade' });
  return { score: Number(row.fit_score), criteria };
}

export function toSummary(row: any, prefs: MatchPrefs | null): TenderSummary {
  return {
    id: row.id,
    sourcePortal: row.source_portal,
    sourceId: row.source_id,
    nitNumber: row.nit_number,
    title: row.title,
    authority: row.authority,
    department: row.department,
    district: row.district,
    location: row.location,
    category: row.category,
    subTrades: row.sub_trades ?? [],
    estimatedValue: row.estimated_value,
    emd: row.emd,
    publishedAt: row.published_at?.toISOString() ?? null,
    closingAt: row.closing_at?.toISOString() ?? null,
    status: tenderStatus(row.closing_at, row.source_status),
    corrigendumCount: row.corrigendum_count ?? 0,
    isDevFixture: row.is_dev_fixture,
    match: buildMatch(row, prefs),
    tracked: !!row.tracked,
    inPipeline: !!row.in_pipeline,
  };
}

export function prefParams(prefs: MatchPrefs | null) {
  return [prefs?.categories ?? [], prefs?.districts ?? [], prefs?.subTrades ?? []];
}
