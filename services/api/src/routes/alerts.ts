import type { FastifyInstance } from 'fastify';
import type { AlertItem } from '@tenderdekho/shared';
import { getUserId } from '../auth';
import { config } from '../config';
import { query } from '../db';

/** In-app alerts feed: closing-soon deadlines and recent corrigenda, from the local database. */
export async function alertRoutes(app: FastifyInstance) {
  app.get('/api/alerts', async (request) => {
    const userId = await getUserId(request);
    const { rows } = await query(
      `WITH base AS (
         SELECT t.id, t.title, t.authority, t.district, t.closing_at, t.is_dev_fixture,
                t.latest_corrigendum_at, t.latest_corrigendum_note,
                (ut.user_id IS NOT NULL) AS tracked
           FROM tenders t
           LEFT JOIN user_tracked_tenders ut ON ut.tender_id = t.id AND ut.user_id = $1::uuid
          WHERE coalesce(lower(t.source_status), '') NOT IN ('cancelled', 'withdrawn')
       )
       SELECT 'closing_soon' AS type, closing_at AS at, NULL AS note, * FROM base
        WHERE closing_at BETWEEN now() AND now() + ($2 || ' days')::interval
       UNION ALL
       SELECT 'corrigendum' AS type, latest_corrigendum_at AS at, latest_corrigendum_note AS note, * FROM base
        WHERE latest_corrigendum_at >= now() - ($3 || ' days')::interval
       ORDER BY tracked DESC, at ASC
       LIMIT 100`,
      [userId, String(config.closingSoonDays), String(config.corrigendumLookbackDays)],
    );
    const items: AlertItem[] = rows.map((r) => ({
      id: `${r.type}:${r.id}`,
      type: r.type,
      at: r.at.toISOString(),
      message: r.type === 'corrigendum' ? (r.note ?? 'A corrigendum was issued for this tender.') : 'Closing soon',
      tender: { id: r.id, title: r.title, authority: r.authority, district: r.district, closingAt: r.closing_at?.toISOString() ?? null, isDevFixture: r.is_dev_fixture },
      tracked: r.tracked,
    }));
    return { items };
  });
}
