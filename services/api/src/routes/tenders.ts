import type { FastifyInstance } from 'fastify';
import { HIGH_VALUE_THRESHOLD, tenderQuerySchema, type TenderDetail, type TenderListResponse } from '@tenderdekho/shared';
import { getUserId } from '../auth';
import { query } from '../db';
import { MATCH_SELECT, loadMatchPrefs, prefParams, toSummary } from '../tenders-sql';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Turns free text into a prefix tsquery: "pune road" -> "pune:* & road:*". */
function toPrefixQuery(q: string) {
  const terms = q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 8);
  return terms.length ? terms.map((t) => `${t}:*`).join(' & ') : null;
}

export async function tenderRoutes(app: FastifyInstance) {
  app.get('/api/tenders', async (request, reply) => {
    const parsed = tenderQuerySchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_query', issues: parsed.error.issues });
    const f = parsed.data;
    const userId = await getUserId(request);
    const prefs = await loadMatchPrefs(userId);

    const params: unknown[] = [...prefParams(prefs), userId];
    const where: string[] = [
      `t.state = 'maharashtra'`,
      `(t.closing_at IS NULL OR t.closing_at >= now())`,
      `coalesce(lower(t.source_status), '') NOT IN ('cancelled', 'withdrawn')`,
    ];
    const add = (sql: (n: string) => string, value: unknown) => {
      params.push(value);
      where.push(sql(`$${params.length}`));
    };

    if (f.q) {
      const tsq = toPrefixQuery(f.q);
      params.push(`%${f.q}%`);
      const like = `$${params.length}`;
      if (tsq) {
        params.push(tsq);
        where.push(`(t.search_vector @@ to_tsquery('simple', $${params.length}) OR t.nit_number ILIKE ${like} OR t.source_id ILIKE ${like} OR t.title ILIKE ${like})`);
      } else {
        where.push(`(t.nit_number ILIKE ${like} OR t.source_id ILIKE ${like} OR t.title ILIKE ${like})`);
      }
    }
    if (f.quick === 'today') where.push(`t.published_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')`);
    if (f.quick === '7d') where.push(`t.published_at >= now() - interval '7 days'`);
    if (f.quick === 'high') add((n) => `t.estimated_value >= ${n}`, HIGH_VALUE_THRESHOLD);
    if (f.minValue != null) add((n) => `t.estimated_value >= ${n}`, f.minValue);
    if (f.maxValue != null) add((n) => `t.estimated_value <= ${n}`, f.maxValue);
    if (f.district) add((n) => `t.district = ${n}`, f.district);
    if (f.category) add((n) => `t.category = ${n}`, f.category);
    if (f.subTrades.length) add((n) => `t.sub_trades && ${n}::text[]`, f.subTrades);

    const order = {
      newest: 't.published_at DESC NULLS LAST',
      closing: 't.closing_at ASC NULLS LAST',
      value: 't.estimated_value DESC NULLS LAST',
      fit: 'fit_score DESC NULLS LAST, t.closing_at ASC NULLS LAST',
    }[f.sort];

    const whereSql = where.join(' AND ');
    const offset = (f.page - 1) * f.pageSize;
    const [list, count] = await Promise.all([
      query(
        `SELECT t.*, ${MATCH_SELECT}, (ut.user_id IS NOT NULL) AS tracked, coalesce(ut.in_pipeline, false) AS in_pipeline
           FROM tenders t
           LEFT JOIN user_tracked_tenders ut ON ut.tender_id = t.id AND ut.user_id = $4::uuid
          WHERE ${whereSql}
          ORDER BY ${order}, t.id
          LIMIT ${f.pageSize} OFFSET ${offset}`,
        params,
      ),
      // $1–$4 are only used by the list query; reference them so Postgres accepts the same params.
      query<{ n: string }>(
        `SELECT count(*) AS n FROM tenders t
          WHERE cardinality($1::text[]) + cardinality($2::text[]) + cardinality($3::text[]) >= 0
            AND ($4::uuid IS NULL OR $4::uuid IS NOT NULL) AND ${whereSql}`,
        params,
      ),
    ]);
    const total = Number(count.rows[0]?.n ?? 0);
    const body: TenderListResponse = {
      items: list.rows.map((r) => toSummary(r, prefs)),
      total,
      page: f.page,
      pageSize: f.pageSize,
      hasMore: offset + list.rows.length < total,
    };
    return body;
  });

  app.get<{ Params: { id: string } }>('/api/tenders/:id', async (request, reply) => {
    const { id } = request.params;
    if (!UUID.test(id)) return reply.code(404).send({ error: 'not_found', message: 'Tender not found.' });
    const userId = await getUserId(request);
    const prefs = await loadMatchPrefs(userId);
    const { rows } = await query(
      `SELECT t.*, ${MATCH_SELECT}, (ut.user_id IS NOT NULL) AS tracked, coalesce(ut.in_pipeline, false) AS in_pipeline, ut.pipeline_stage
         FROM tenders t
         LEFT JOIN user_tracked_tenders ut ON ut.tender_id = t.id AND ut.user_id = $4::uuid
        WHERE t.id = $5`,
      [...prefParams(prefs), userId, id],
    );
    const row = rows[0];
    if (!row) return reply.code(404).send({ error: 'not_found', message: 'Tender not found.' });
    const [docs, items] = await Promise.all([
      query('SELECT * FROM tender_documents WHERE tender_id = $1 ORDER BY is_mandatory DESC, name', [id]),
      query('SELECT * FROM tender_items WHERE tender_id = $1 ORDER BY line_no', [id]),
    ]);
    const detail: TenderDetail = {
      ...toSummary(row, prefs),
      tenderFee: row.tender_fee,
      openingAt: row.opening_at?.toISOString() ?? null,
      milestones: row.milestones ?? [],
      sourceStatus: row.source_status,
      sourceUrl: row.source_url,
      description: row.description,
      eligibilitySummary: row.eligibility_summary,
      msmeExemption: row.msme_exemption,
      startupExemption: row.startup_exemption,
      latestCorrigendumAt: row.latest_corrigendum_at?.toISOString() ?? null,
      latestCorrigendumNote: row.latest_corrigendum_note,
      detailSyncedAt: row.detail_synced_at?.toISOString() ?? null,
      listSyncedAt: row.list_synced_at?.toISOString() ?? null,
      pipelineStage: row.pipeline_stage ?? null,
      documents: docs.rows.map((d) => ({ id: d.id, name: d.name, docType: d.doc_type, isMandatory: d.is_mandatory, url: d.url, sizeBytes: d.size_bytes == null ? null : Number(d.size_bytes) })),
      items: items.rows.map((i) => ({ id: i.id, lineNo: i.line_no, description: i.description, quantity: i.quantity, unit: i.unit, estimatedRate: i.estimated_rate })),
    };
    return detail;
  });
}
