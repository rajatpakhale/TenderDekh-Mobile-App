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

const H = 3_600_000;
const D = 24 * H;
const at = (ms: number) => new Date(Date.now() + ms);

interface Fixture {
  title: string; authority: string; department?: string; district: string; location?: string;
  category: string; subTrades: string[]; value?: number; emd?: number; fee?: number;
  publishedAgo: number; closesIn: number; sourceStatus?: string; corrigendum?: { ago: number; note: string };
  eligibility?: string; msme?: boolean; docs?: [string, boolean][]; items?: [string, number, string][];
}

const fixtures: Fixture[] = [
  { title: 'Strengthening and resurfacing of district road, 6.2 km stretch', authority: 'PWD Division, Pune (sample)', department: 'Public Works Department', district: 'pune', location: 'Haveli taluka', category: 'civil', subTrades: ['roads'], value: 48_500_000, emd: 485_000, fee: 5_900, publishedAgo: 3 * H, closesIn: 12 * D, eligibility: 'Sample text: registered contractor class and similar-work experience as per notice.', msme: true,
    docs: [['Notice inviting tender (NIT)', true], ['BOQ spreadsheet', true], ['Registration certificate', true], ['Drawings', false]],
    items: [['Scarifying existing bituminous surface', 37_200, 'sq m'], ['Bituminous macadam, 50 mm', 1_860, 'cu m'], ['Road marking with thermoplastic paint', 2_400, 'sq m']] },
  { title: 'Construction of community hall with RCC frame structure', authority: 'Zilla Parishad, Nashik (sample)', department: 'Rural Development', district: 'nashik', location: 'Sinnar', category: 'civil', subTrades: ['buildings'], value: 18_750_000, emd: 187_500, publishedAgo: 5 * H, closesIn: 2 * D + 4 * H,
    docs: [['NIT', true], ['Structural drawings', true]], items: [['RCC M25 for columns and beams', 210, 'cu m'], ['Brick masonry in CM 1:6', 480, 'cu m']] },
  { title: 'Supply, installation and commissioning of 500 kW rooftop solar plant', authority: 'Municipal Corporation, Nagpur (sample)', department: 'Electrical Department', district: 'nagpur', category: 'electrical', subTrades: ['solar', 'power'], value: 212_000_000, emd: 2_120_000, fee: 11_800, publishedAgo: 2 * D, closesIn: 20 * D, msme: true,
    corrigendum: { ago: 1 * D, note: 'Sample corrigendum: bid closing date extended by 7 days.' },
    docs: [['NIT', true], ['Technical specifications', true], ['OEM authorisation format', true]] },
  { title: 'Annual maintenance of HVAC systems at district hospital', authority: 'Public Health Department, Thane (sample)', district: 'thane', category: 'facilities', subTrades: ['hvac', 'maintenance'], value: 6_400_000, emd: 64_000, publishedAgo: 1 * D, closesIn: 1 * D + 6 * H },
  { title: 'Pipeline replacement for rural water supply scheme', authority: 'Jal Jeevan Mission Cell, Satara (sample)', district: 'satara', category: 'civil', subTrades: ['water'], value: 135_000_000, emd: 1_350_000, publishedAgo: 4 * D, closesIn: 9 * D,
    items: [['DI K7 pipe, 200 mm dia', 8_400, 'm'], ['Sluice valve, 200 mm', 24, 'nos']] },
  { title: 'Hiring of heavy vehicles for solid waste transportation', authority: 'Municipal Council, Solapur (sample)', district: 'solapur', category: 'transport', subTrades: ['heavy-fleet'], value: 32_000_000, publishedAgo: 6 * D, closesIn: 5 * D },
  { title: 'CCTV surveillance system for city traffic junctions', authority: 'Smart City Cell, Pune (sample)', district: 'pune', category: 'it', subTrades: ['it-surveillance'], value: 96_000_000, emd: 960_000, publishedAgo: 2 * H, closesIn: 15 * D, docs: [['NIT', true], ['Junction list', false]] },
  { title: 'Supply of office furniture to taluka offices', authority: 'Collector Office, Kolhapur (sample)', district: 'kolhapur', category: 'supply', subTrades: ['goods-supply'], value: 2_350_000, emd: 47_000, publishedAgo: 3 * D, closesIn: 7 * D },
  { title: 'Plumbing and sanitary works for school building', authority: 'Zilla Parishad, Ratnagiri (sample)', district: 'ratnagiri', category: 'plumbing', subTrades: [], publishedAgo: 8 * D, closesIn: 6 * D },
  { title: 'Drip irrigation system for government farm', authority: 'Agriculture Department, Jalgaon (sample)', district: 'jalgaon', category: 'agriculture', subTrades: [], value: 4_100_000, publishedAgo: 10 * D, closesIn: 10 * D },
  { title: 'Electrification of new railway goods shed', authority: 'Railway Division, Mumbai (sample)', district: 'mumbai-suburban', category: 'electrical', subTrades: ['power'], value: 78_000_000, emd: 780_000, publishedAgo: 1 * D + 2 * H, closesIn: 18 * D,
    corrigendum: { ago: 3 * D, note: 'Sample corrigendum: revised BOQ uploaded.' } },
  { title: 'Concrete road with drainage, ward 14', authority: 'Municipal Corporation, Chhatrapati Sambhajinagar (sample)', district: 'chhatrapati-sambhajinagar', category: 'civil', subTrades: ['roads'], value: 27_600_000, emd: 276_000, publishedAgo: 12 * D, closesIn: 3 * D },
  // Missing optional fields: no value, EMD, authority detail or category.
  { title: 'Repairs to staff quarters (details pending in source notice)', authority: 'Irrigation Division, Amravati (sample)', district: 'amravati', category: 'civil', subTrades: [], publishedAgo: 1 * H, closesIn: 11 * D },
  // Closed tender — excluded from Discover, still visible on detail / tracked.
  { title: 'Desilting of storm water drains before monsoon', authority: 'Municipal Corporation, Pune (sample)', district: 'pune', category: 'civil', subTrades: ['water'], value: 11_000_000, emd: 110_000, publishedAgo: 30 * D, closesIn: -2 * D },
  // Cancelled at source.
  { title: 'Supply of street-light LED fixtures', authority: 'Municipal Council, Latur (sample)', district: 'latur', category: 'electrical', subTrades: ['power'], value: 8_800_000, publishedAgo: 9 * D, closesIn: 4 * D, sourceStatus: 'cancelled' },
  { title: 'Upgradation of district court building, phase 2', authority: 'PWD Division, Nagpur (sample)', district: 'nagpur', category: 'civil', subTrades: ['buildings'], value: 145_000_000, emd: 1_450_000, publishedAgo: 5 * D, closesIn: 25 * D },
];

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
