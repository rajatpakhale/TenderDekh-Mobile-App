/**
 * DEVELOPMENT FIXTURES — NOT REAL TENDERS.
 *
 * Seeds clearly labelled sample records so the UI can be built and tested before the
 * TenderProcure sync worker is connected. Every row has is_dev_fixture = true,
 * source_portal = 'dev-fixture', a "DEV-FIX-" id, "(sample)" in the authority name,
 * and no source URL. The web app shows a "Sample data" banner and badge for them.
 *
 * Dates are relative to the moment you run the seed. Refuses to run in production.
 */
import { pool } from './db';
import { config } from './config';

if (config.isProduction) {
  console.error('Refusing to seed development fixtures in production.');
  process.exit(1);
}

import { D, at, fixtures } from './dev-fixtures';

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM tenders WHERE is_dev_fixture`);
    let n = 0;
    for (const [i, f] of fixtures.entries()) {
      const id = `DEV-FIX-${String(i + 1).padStart(4, '0')}`;
      const published = at(-f.publishedAgo);
      const closing = at(f.closesIn);
      const milestones = [
        { label: 'Published', at: published.toISOString() },
        { label: 'Bid submission closes', at: closing.toISOString() },
        { label: 'Technical bid opening', at: at(f.closesIn + 2 * D).toISOString() },
      ];
      const { rows } = await client.query(
        `INSERT INTO tenders (source_portal, source_id, nit_number, title, authority, department, district, location, category, sub_trades,
                              estimated_value, emd, tender_fee, published_at, closing_at, opening_at, milestones, source_status,
                              eligibility_summary, msme_exemption, corrigendum_count, latest_corrigendum_at, latest_corrigendum_note,
                              is_dev_fixture, list_synced_at, detail_synced_at)
         VALUES ('dev-fixture', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, true, NULL, NULL)
         RETURNING id`,
        [id, `${id}/NIT`, f.title, f.authority, f.department ?? null, f.district, f.location ?? null, f.category, f.subTrades,
         f.value ?? null, f.emd ?? null, f.fee ?? null, published, closing, at(f.closesIn + 2 * D), JSON.stringify(milestones),
         f.sourceStatus ?? null, f.eligibility ?? null, f.msme ?? null, f.corrigendum ? 1 : 0,
         f.corrigendum ? at(-f.corrigendum.ago) : null, f.corrigendum?.note ?? null],
      );
      const tenderId = rows[0].id;
      for (const [name, mandatory] of f.docs ?? []) {
        await client.query('INSERT INTO tender_documents (tender_id, name, is_mandatory) VALUES ($1, $2, $3)', [tenderId, name, mandatory]);
      }
      for (const [j, [desc, qty, unit]] of (f.items ?? []).entries()) {
        await client.query('INSERT INTO tender_items (tender_id, line_no, description, quantity, unit) VALUES ($1, $2, $3, $4, $5)', [tenderId, j + 1, desc, qty, unit]);
      }
      n++;
    }
    await client.query('COMMIT');
    console.log(`Seeded ${n} development fixture tenders (is_dev_fixture = true).`);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
