import type { FastifyInstance } from 'fastify';
import {
  CATEGORIES, CONTRACT_BANDS, DISTRICTS, FIRM_TYPES, LANGUAGES, TURNOVER_BANDS, VALUE_STEPS, EXPERIENCE_BANDS, HIGH_VALUE_THRESHOLD, PIPELINE_STAGES, QUICK_FILTERS, SORT_OPTIONS,
  type ConfigResponse, type SyncStatusResponse,
} from '@tenderdekho/shared';
import { config } from '../config';
import { query } from '../db';

export async function systemRoutes(app: FastifyInstance) {
  app.get('/healthz', async (_req, reply) => {
    try {
      await query('SELECT 1');
      return { ok: true };
    } catch {
      return reply.code(503).send({ ok: false, database: 'unreachable' });
    }
  });

  app.get('/api/config', async (): Promise<ConfigResponse> => ({
    state: config.defaultState,
    districts: DISTRICTS,
    categories: CATEGORIES,
    quickFilters: [...QUICK_FILTERS],
    sortOptions: [...SORT_OPTIONS],
    pipelineStages: [...PIPELINE_STAGES],
    experienceBands: [...EXPERIENCE_BANDS],
    business: { firmTypes: [...FIRM_TYPES], turnoverBands: [...TURNOVER_BANDS], contractBands: [...CONTRACT_BANDS], valueSteps: [...VALUE_STEPS], languages: [...LANGUAGES] },
    highValueThreshold: HIGH_VALUE_THRESHOLD,
    auth: { googleClientId: config.googleClientId, demoLoginEnabled: config.demoLoginEnabled },
    alertWindows: { closingSoonDays: config.closingSoonDays, corrigendumLookbackDays: config.corrigendumLookbackDays },
  }));

  app.get('/api/sync/status', async (): Promise<SyncStatusResponse> => {
    const [runs, last, counts] = await Promise.all([
      query('SELECT * FROM sync_runs ORDER BY started_at DESC LIMIT 10'),
      query(`SELECT max(finished_at) AS at FROM sync_runs WHERE job = 'list' AND status = 'succeeded'`),
      query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE is_dev_fixture)::int AS fixtures FROM tenders`),
    ]);
    return {
      lastSuccessfulListSyncAt: last.rows[0]?.at?.toISOString() ?? null,
      recentRuns: runs.rows.map((r) => ({
        id: r.id, job: r.job, status: r.status, startedAt: r.started_at.toISOString(),
        finishedAt: r.finished_at?.toISOString() ?? null, recordsUpserted: r.records_upserted, error: r.error,
      })),
      tenderCount: counts.rows[0].total,
      devFixtureCount: counts.rows[0].fixtures,
    };
  });
}
