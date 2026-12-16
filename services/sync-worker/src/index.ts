/**
 * TenderProcure batch sync worker — SKELETON.
 *
 * Implemented: scheduling, sync_runs bookkeeping, HTTP 429 / Retry-After handling,
 * credential isolation (credentials are read only here).
 *
 * NOT implemented (needs the TenderProcure Distribution API documentation):
 *   - authentication header format and query parameters for GET /tenders and GET /tenders/:id
 *   - the response shape and the mapping into the `tenders`, `tender_documents`, `tender_items` tables
 *   - the departments endpoint
 * Each job records a failed sync_run with a clear message instead of pretending to sync.
 */
import pg from 'pg';

const env = process.env;
const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
const minutes = (v: string | undefined, d: number) => (Number(v) > 0 ? Number(v) : d) * 60_000;

const settings = {
  baseUrl: env.TENDERPROCURE_BASE_URL?.replace(/\/$/, '') || null,
  apiKey: env.TENDERPROCURE_API_KEY || null,
  state: env.SYNC_STATE ?? 'maharashtra',
  portals: (env.SYNC_PORTALS ?? 'railway,gem,eproc').split(',').map((s) => s.trim()).filter(Boolean),
  listEvery: minutes(env.SYNC_LIST_INTERVAL_MIN, 30),
  detailEvery: minutes(env.SYNC_DETAIL_INTERVAL_MIN, 15),
  departmentsEvery: minutes(env.SYNC_DEPARTMENTS_INTERVAL_HOURS ? String(Number(env.SYNC_DEPARTMENTS_INTERVAL_HOURS) * 60) : undefined, 24 * 60),
};

class NotImplementedError extends Error {}

/** GET with retry on 429 honouring Retry-After (seconds or HTTP date). */
export async function tpGet(path: string, attempt = 0): Promise<unknown> {
  if (!settings.baseUrl || !settings.apiKey) throw new Error('TENDERPROCURE_BASE_URL / TENDERPROCURE_API_KEY not set.');
  // TODO(confirm): header name/scheme per TenderProcure docs.
  const res = await fetch(`${settings.baseUrl}${path}`, { headers: { Authorization: `Bearer ${settings.apiKey}` } });
  if (res.status === 429 && attempt < 5) {
    const ra = res.headers.get('retry-after');
    const wait = ra ? (Number.isFinite(Number(ra)) ? Number(ra) * 1000 : Math.max(0, Date.parse(ra) - Date.now())) : 2 ** attempt * 1000;
    console.warn(`429 from TenderProcure; retrying in ${Math.round(wait / 1000)}s`);
    await new Promise((r) => setTimeout(r, wait));
    return tpGet(path, attempt + 1);
  }
  if (!res.ok) throw new Error(`TenderProcure ${path} responded ${res.status}`);
  return res.json();
}

async function run(job: 'list' | 'detail' | 'departments', fn: () => Promise<{ seen: number; upserted: number }>) {
  const { rows } = await pool.query(`INSERT INTO sync_runs (job, status) VALUES ($1, 'running') RETURNING id`, [job]);
  const id = rows[0].id;
  try {
    const r = await fn();
    await pool.query(`UPDATE sync_runs SET status='succeeded', finished_at=now(), records_seen=$2, records_upserted=$3 WHERE id=$1`, [id, r.seen, r.upserted]);
    console.log(`[${job}] succeeded: ${r.upserted}/${r.seen}`);
  } catch (e) {
    // Never include credentials in stored errors.
    const message = (e as Error).message.replaceAll(settings.apiKey ?? '\u0000', '***');
    await pool.query(`UPDATE sync_runs SET status='failed', finished_at=now(), error=$2 WHERE id=$1`, [id, message]);
    console.error(`[${job}] failed: ${message}`);
  }
}

const listJob = async () => {
  throw new NotImplementedError(`List sync for portals ${settings.portals.join(', ')} (state ${settings.state}) awaits the TenderProcure field mapping.`);
};
const detailJob = async () => {
  throw new NotImplementedError('Detail enrichment awaits the TenderProcure field mapping.');
};
const departmentsJob = async () => {
  throw new NotImplementedError('Departments refresh awaits the TenderProcure endpoint details.');
};

async function main() {
  const once = process.argv.includes('--once');
  if (!settings.baseUrl || !settings.apiKey) console.warn('TenderProcure credentials are not configured; jobs will record failures.');
  await run('list', listJob);
  await run('detail', detailJob);
  await run('departments', departmentsJob);
  if (once) return pool.end();
  setInterval(() => run('list', listJob), settings.listEvery);
  setInterval(() => run('detail', detailJob), settings.detailEvery);
  setInterval(() => run('departments', departmentsJob), settings.departmentsEvery);
}

main().catch((e) => { console.error(e); process.exit(1); });
