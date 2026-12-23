import type { FastifyInstance } from 'fastify';
import { emptyBusinessProfile, updateMeSchema, type BusinessProfile, type MeResponse } from '@tenderdekho/shared';
import { requireUserId } from '../auth';
import { pool, query } from '../db';
import { loadMatchPrefs, prefParams, toSummary, MATCH_SELECT } from '../tenders-sql';

async function loadMe(userId: string): Promise<MeResponse | null> {
  const { rows } = await query(
    `SELECT u.*, p.categories, p.sub_trades, p.districts, p.alerts, p.ui, to_jsonb(b.*) AS business,
            (SELECT count(*) FROM user_tracked_tenders WHERE user_id = u.id)::int AS tracked_count,
            (SELECT count(*) FROM user_tracked_tenders WHERE user_id = u.id AND in_pipeline)::int AS pipeline_count
       FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id
       LEFT JOIN business_profiles b ON b.user_id = u.id
      WHERE u.id = $1`,
    [userId],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    user: {
      id: r.id, email: r.email, fullName: r.full_name, phone: r.phone, district: r.district, taluka: r.taluka,
      experienceBand: r.experience_band, onboardingComplete: r.onboarding_complete, isDemo: r.is_demo,
    },
    preferences: {
      categories: r.categories ?? [], subTrades: r.sub_trades ?? [], districts: r.districts ?? [],
      alerts: r.alerts ?? { closingSoon: true, corrigendum: true, whatsappDigest: false },
      ui: r.ui ?? {},
    },
    business: toBusiness(r.business),
    counts: { tracked: r.tracked_count, pipeline: r.pipeline_count },
  };
}

function toBusiness(b: any): BusinessProfile {
  if (!b) return emptyBusinessProfile();
  const num = (v: unknown) => (v == null ? null : Number(v));
  return {
    firmName: b.firm_name, firmType: b.firm_type, designation: b.designation, addressLine: b.address_line, pincode: b.pincode,
    gstin: b.gstin, udyamNumber: b.udyam_number, dpiitStartup: b.dpiit_startup, contractorRegistration: b.contractor_registration,
    turnoverBand: b.turnover_band, largestContractBand: b.largest_contract_band,
    preferredValueMin: num(b.preferred_value_min), preferredValueMax: num(b.preferred_value_max),
    whatsappConsent: b.whatsapp_consent, whatsappConsentAt: b.whatsapp_consent_at, preferredLanguage: b.preferred_language,
  };
}

const BUSINESS_COLUMNS: Record<string, string> = {
  firmName: 'firm_name', firmType: 'firm_type', designation: 'designation', addressLine: 'address_line', pincode: 'pincode',
  gstin: 'gstin', udyamNumber: 'udyam_number', dpiitStartup: 'dpiit_startup', contractorRegistration: 'contractor_registration',
  turnoverBand: 'turnover_band', largestContractBand: 'largest_contract_band',
  preferredValueMin: 'preferred_value_min', preferredValueMax: 'preferred_value_max',
  whatsappConsent: 'whatsapp_consent', preferredLanguage: 'preferred_language',
};

export async function meRoutes(app: FastifyInstance) {
  app.get('/api/me', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;
    const me = await loadMe(userId);
    if (!me) return reply.code(401).send({ error: 'unauthenticated' });
    return me;
  });

  app.patch('/api/me', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;
    const parsed = updateMeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'validation_failed', message: 'Some fields need attention.', issues: parsed.error.issues });
    }
    const b = parsed.data;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const userCols: [string, unknown][] = [];
      if (b.fullName !== undefined) userCols.push(['full_name', b.fullName]);
      if (b.phone !== undefined) userCols.push(['phone', b.phone || null]);
      if (b.district !== undefined) userCols.push(['district', b.district]);
      if (b.taluka !== undefined) userCols.push(['taluka', b.taluka || null]);
      if (b.experienceBand !== undefined) userCols.push(['experience_band', b.experienceBand]);
      if (b.onboardingComplete !== undefined) userCols.push(['onboarding_complete', b.onboardingComplete]);
      if (userCols.length) {
        const sets = userCols.map(([c], i) => `${c} = $${i + 2}`).join(', ');
        await client.query(`UPDATE users SET ${sets}, updated_at = now() WHERE id = $1`, [userId, ...userCols.map(([, v]) => v)]);
      }
      const prefCols: [string, unknown, string?][] = [];
      if (b.categories !== undefined) prefCols.push(['categories', b.categories]);
      if (b.subTrades !== undefined) prefCols.push(['sub_trades', b.subTrades]);
      if (b.districts !== undefined) prefCols.push(['districts', b.districts]);
      if (b.alerts !== undefined) prefCols.push(['alerts', JSON.stringify(b.alerts), 'jsonb']);
      await client.query('INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
      if (prefCols.length) {
        const sets = prefCols.map(([c, , cast], i) => `${c} = $${i + 2}${cast ? `::${cast}` : ''}`).join(', ');
        await client.query(`UPDATE user_preferences SET ${sets}, updated_at = now() WHERE user_id = $1`, [userId, ...prefCols.map(([, v]) => v)]);
      }
      if (b.business !== undefined) {
        const entries = Object.entries(b.business).map(([k, v]) => [BUSINESS_COLUMNS[k]!, v === '' ? null : v] as const);
        const sets = entries.map(([c], i) => `${c} = $${i + 2}`);
        const consentIdx = entries.findIndex(([c]) => c === 'whatsapp_consent');
        if (consentIdx >= 0) {
          // Keep the time consent was first given while it stays on; clear it when consent is withdrawn.
          // (SET expressions read the row's old values.)
          sets.push(`whatsapp_consent_at = CASE WHEN $${consentIdx + 2}::boolean THEN COALESCE(CASE WHEN whatsapp_consent THEN whatsapp_consent_at END, now()) ELSE NULL END`);
        }
        await client.query('INSERT INTO business_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
        if (entries.length) {
          await client.query(`UPDATE business_profiles SET ${sets.join(', ')}, updated_at = now() WHERE user_id = $1`, [userId, ...entries.map(([, v]) => v)]);
        }
      }
      if (b.ui !== undefined) {
        // Shallow-merge UI keys so the tour state and onboarding flags don't overwrite each other.
        await client.query(`UPDATE user_preferences SET ui = ui || $2::jsonb, updated_at = now() WHERE user_id = $1`, [userId, JSON.stringify(b.ui)]);
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return loadMe(userId);
  });

  const listTracked = (pipelineOnly: boolean) => async (request: any, reply: any) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;
    const prefs = await loadMatchPrefs(userId);
    const { rows } = await query(
      `SELECT t.*, ${MATCH_SELECT}, true AS tracked, ut.in_pipeline, ut.pipeline_stage, ut.tracked_at, ut.pipeline_added_at
         FROM user_tracked_tenders ut JOIN tenders t ON t.id = ut.tender_id
        WHERE ut.user_id = $4 ${pipelineOnly ? 'AND ut.in_pipeline' : ''}
        ORDER BY (t.closing_at < now()) ASC, t.closing_at ASC NULLS LAST`,
      [...prefParams(prefs), userId],
    );
    return {
      items: rows.map((r) => ({
        ...toSummary(r, prefs),
        pipelineStage: r.pipeline_stage,
        trackedAt: r.tracked_at.toISOString(),
        pipelineAddedAt: r.pipeline_added_at?.toISOString() ?? null,
      })),
    };
  };
  app.get('/api/me/tracked', listTracked(false));
  app.get('/api/me/pipeline', listTracked(true));

  /** Track toggle. Untracking also removes the tender from the pipeline (same row). */
  app.post<{ Params: { id: string } }>('/api/me/tracked/:id', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;
    const exists = await query('SELECT 1 FROM tenders WHERE id::text = $1', [request.params.id]);
    if (!exists.rowCount) return reply.code(404).send({ error: 'not_found', message: 'Tender not found.' });
    const del = await query('DELETE FROM user_tracked_tenders WHERE user_id = $1 AND tender_id = $2', [userId, request.params.id]);
    if (del.rowCount) return { tracked: false, inPipeline: false };
    await query('INSERT INTO user_tracked_tenders (user_id, tender_id) VALUES ($1, $2)', [userId, request.params.id]);
    return { tracked: true, inPipeline: false };
  });

  /** Pipeline upsert: marks in_pipeline with the default 'shortlisted' stage, and tracks. */
  app.post<{ Params: { id: string } }>('/api/me/pipeline/:id', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;
    const exists = await query('SELECT 1 FROM tenders WHERE id::text = $1', [request.params.id]);
    if (!exists.rowCount) return reply.code(404).send({ error: 'not_found', message: 'Tender not found.' });
    await query(
      `INSERT INTO user_tracked_tenders (user_id, tender_id, in_pipeline, pipeline_stage, pipeline_added_at)
            VALUES ($1, $2, true, 'shortlisted', now())
       ON CONFLICT (user_id, tender_id) DO UPDATE
             SET in_pipeline = true,
                 pipeline_stage = coalesce(user_tracked_tenders.pipeline_stage, 'shortlisted'),
                 pipeline_added_at = coalesce(user_tracked_tenders.pipeline_added_at, now())`,
      [userId, request.params.id],
    );
    return { tracked: true, inPipeline: true, pipelineStage: 'shortlisted' };
  });
}
