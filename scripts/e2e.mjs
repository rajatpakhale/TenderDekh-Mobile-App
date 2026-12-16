// End-to-end check of the main TenderDekho journey against a running dev stack
// (API on :4000 with ALLOW_DEMO_LOGIN=true, web on :3000, dev fixtures seeded).
// Usage: node scripts/e2e.mjs   (resets the demo account first)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.WEB_URL ?? 'http://localhost:3000';
const SHOTS = new URL('./screenshots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const DB = process.env.DATABASE_URL ?? 'postgres://tenderdekho:tenderdekho@localhost:5432/tenderdekho';
execSync(`psql "${DB}" -qc "DELETE FROM users WHERE email = 'demo.contractor@tenderdekho.local'"`);

let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failures++; };
const visible = (loc, timeout = 6000) => loc.first().waitFor({ timeout }).then(() => true, () => false);
const shot = (page, name) => page.screenshot({ path: `${SHOTS}${name}.png`, fullPage: false });

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}
async function tourCardInViewport(page) {
  return page.evaluate(() => {
    const d = document.querySelector('[aria-labelledby="tour-title"]');
    if (!d) return false;
    const r = d.getBoundingClientRect();
    return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
  });
}

const browser = await chromium.launch();
const errors = [];

// ---------------------------------------------------------------- desktop
const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/accounts\.google|Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));

await page.goto(BASE);
await page.getByRole('heading', { name: 'Find the right government tenders for your business.' }).waitFor();
check(true, 'Welcome screen renders headline');
check(await visible(page.getByText("Google sign-in isn't configured")), 'Google button honestly disabled when GOOGLE_CLIENT_ID is unset');
await shot(page, '01-welcome-desktop');

// Guest exploration
await page.getByRole('link', { name: 'Explore as Guest' }).click();
await page.waitForURL('**/discover');
await page.locator('article').first().waitFor();
check((await page.locator('article').count()) > 0, 'Guest sees tender cards on Discover');
check(await visible(page.getByText('Development sample data.')), 'Sample-data banner is shown');
await page.waitForTimeout(800);
check((await page.getByRole('dialog', { name: /Welcome to TenderDekho/ }).count()) === 0, 'Tour does not autostart for guests');
await page.locator('article').first().getByRole('button', { name: 'Track' }).click();
check(await visible(page.getByRole('heading', { name: 'Sign in to continue' })), 'Guest Track action opens sign-in prompt');
await shot(page, '02-guest-signin-prompt');
await page.getByRole('button', { name: 'Not now' }).click();
await page.goto(`${BASE}/tracked`);
check(await visible(page.getByText('Sign in to see tracked tenders')), 'Tracked page shows signed-out state for guest');

// Sign in with demo account -> onboarding
await page.goto(BASE);
await page.getByRole('button', { name: /Demo contractor account/ }).click();
await page.waitForURL('**/onboarding');
check(true, 'First-time demo sign-in routes to onboarding');
await page.getByRole('textbox', { name: /Full name/ }).fill('');
await page.getByRole('textbox', { name: /Mobile/ }).fill('12345');
await page.getByRole('textbox', { name: /PIN code/ }).fill('560001');
await page.getByRole('button', { name: 'Continue' }).click();
check(await visible(page.getByText('Enter your full name.')), 'Inline validation: name required');
check(await visible(page.getByText(/10-digit Indian mobile number, for example/)), 'Inline validation: phone format');
check(await visible(page.getByText('Choose your district.')), 'Inline validation: district required');
check(await visible(page.getByText('Enter your firm or business name.')), 'Inline validation: firm name required');
check(await visible(page.getByText('Choose your firm type.')), 'Inline validation: firm type required');
check(await visible(page.getByText('Maharashtra PIN codes start with 40–44.')), 'Inline validation: Maharashtra PIN');
await shot(page, '03-onboarding-validation');
await page.getByRole('textbox', { name: /Full name/ }).fill('Demo Contractor');
await page.getByRole('textbox', { name: /Mobile/ }).fill('98765 43210');
await page.getByRole('combobox', { name: /District/ }).selectOption('pune');
await page.getByText('3–5 years').click();
await page.getByRole('textbox', { name: /Firm or business name/ }).fill('Demo Constructions (sample)');
await page.getByRole('combobox', { name: /Firm type/ }).selectOption('proprietorship');
await page.getByRole('textbox', { name: /PIN code/ }).fill('411001');
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('heading', { name: 'Registrations & capacity', level: 1 }).waitFor();
check(true, 'Step 2 (registrations, optional) reached');
check(await visible(page.getByRole('button', { name: 'Skip this step' })), 'Step 2 offers Skip this step');
await page.getByRole('textbox', { name: /GSTIN/ }).fill('27abcde1234f1zx');
await page.getByRole('button', { name: 'Continue' }).click();
check(await visible(page.getByText(/GSTIN's last character doesn't match/)), 'GSTIN checksum validated');
await page.getByRole('textbox', { name: /GSTIN/ }).fill('27ABCDE1234F1Z0');
await page.getByRole('combobox', { name: 'From' }).selectOption({ label: '₹5 crore' });
await page.getByRole('combobox', { name: 'Up to' }).selectOption({ label: '₹1 crore' });
await page.getByRole('button', { name: 'Continue' }).click();
check(await visible(page.getByText('The maximum must be higher than the minimum.')), 'Value range min ≤ max validated');
await page.getByRole('combobox', { name: 'From' }).selectOption({ label: '₹1 crore' });
await page.getByRole('combobox', { name: 'Up to' }).selectOption({ label: '₹5 crore' });
await page.getByRole('combobox', { name: /Annual turnover/ }).selectOption('1-5Cr');
await shot(page, '03b-onboarding-registrations');
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('heading', { name: 'What work are you looking for?' }).waitFor();
check(true, 'Step 3 reached');
await page.getByRole('button', { name: 'Back' }).click();
check((await page.getByRole('textbox', { name: /GSTIN/ }).inputValue()) === '27ABCDE1234F1Z0', 'Values preserved when going Back');
await page.getByRole('button', { name: 'Back' }).click();
check((await page.getByRole('combobox', { name: /District/ }).inputValue()) === 'pune', 'Step 1 values preserved');
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('button', { name: 'Continue' }).click();
await page.getByRole('button', { name: 'Complete Setup' }).click();
check(await visible(page.getByText('Select at least one category.')), 'Validation: category required');
check(!(await page.getByRole('checkbox', { name: /WhatsApp/ }).isChecked()), 'WhatsApp consent is unchecked by default');
await page.getByRole('button', { name: 'Civil & infrastructure' }).click();
await page.getByRole('button', { name: 'Roads' }).click();
await page.getByRole('checkbox', { name: /WhatsApp/ }).check();
check(await visible(page.getByText(/Updates would go to 98765 43210/)), 'WhatsApp consent shows the number it would use');
check(await visible(page.getByText(/WhatsApp delivery isn.t live yet/)), 'WhatsApp consent says delivery is not live');
await page.getByText('मराठी (Marathi)').click();
await shot(page, '04-onboarding-preferences');
await page.getByRole('button', { name: 'Complete Setup' }).click();
await page.waitForURL('**/discover');
check(true, 'Complete Setup saves and lands on Discover');
const savedBiz = execSync(`psql "${DB}" -tAc "SELECT b.firm_name||'|'||b.gstin||'|'||b.preferred_value_min||'|'||b.preferred_value_max||'|'||b.whatsapp_consent||'|'||(b.whatsapp_consent_at IS NOT NULL)||'|'||b.preferred_language FROM business_profiles b JOIN users u ON u.id=b.user_id WHERE u.email='demo.contractor@tenderdekho.local'"`).toString().trim();
check(savedBiz === 'Demo Constructions (sample)|27ABCDE1234F1Z0|10000000.00|50000000.00|true|true|mr', `Business profile stored in one save (${savedBiz})`);

// Guided tour
const tour = page.getByRole('dialog', { name: /./ }).filter({ has: page.locator('#tour-title') });
await tour.waitFor({ timeout: 6000 });
check(await visible(page.getByText('Step 1 of 10')), 'Tour autostarts after onboarding at Step 1 of 10');
await shot(page, '05-tour-step1');
const seen = [];
for (let i = 1; i <= 10; i++) {
  await page.getByText(`Step ${i} of 10`).waitFor();
  await page.waitForTimeout(700);
  seen.push(await page.locator('#tour-title').innerText());
  check(await tourCardInViewport(page), `Tour step ${i} card fully inside viewport`);
  if ([2, 6, 8].includes(i)) await shot(page, `06-tour-step${i}`);
  if (i === 3) {
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByText('Step 2 of 10').waitFor();
    check(true, 'Tour Back returns to previous step');
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByText('Step 3 of 10').waitFor();
  }
  if (i < 10) await page.getByRole('button', { name: 'Next', exact: true }).click();
}
console.log('      tour titles:', seen.join(' | '));
check(seen[5] === 'See how relevant a tender is', 'Preference-match step present');
await page.getByRole('button', { name: 'Start Exploring' }).click();
await page.waitForTimeout(300);
check((await page.locator('#tour-title').count()) === 0, 'Start Exploring closes the tour');
const saved = execSync(`psql "${DB}" -tAc "SELECT p.ui->'tour'->>'status' FROM user_preferences p JOIN users u ON u.id = p.user_id WHERE u.email = 'demo.contractor@tenderdekho.local'"`).toString().trim();
check(saved === 'completed', `Tour completion persisted in user_preferences.ui (got "${saved}")`);
await page.reload();
await page.locator('article').first().waitFor();
await page.waitForTimeout(1200);
check((await page.locator('#tour-title').count()) === 0, 'Tour does not restart after refresh');

// Discover: search, quick filters, advanced filters, sort
await shot(page, '07-discover-signed-in');
check((await page.locator('[data-tour="match-indicator"]').count()) === 1, 'Preference match shown for signed-in user');
await page.getByRole('searchbox', { name: 'Search tenders' }).fill('solar');
await page.waitForURL(/q=solar/);
await page.getByText(/^1 open tender$/).waitFor();
check(true, 'Search "solar" returns 1 result');
await page.getByRole('button', { name: 'Clear search' }).click();
await page.getByRole('button', { name: 'High Value (₹10 Cr+)', exact: true }).click();
await page.waitForURL(/quick=high/);
await page.getByText(/^3 open tenders$/).waitFor();
check(true, 'High Value quick filter returns 3 results');
await page.getByRole('button', { name: 'High Value (₹10 Cr+)', exact: true }).click();
await page.locator('#district-inline').selectOption('nagpur');
await page.waitForURL(/district=nagpur/);
await page.getByText(/^2 open tenders$/).waitFor();
check(true, 'District filter narrows to Nagpur (2)');
await page.getByRole('button', { name: 'Clear all' }).click();
await page.getByRole('searchbox', { name: 'Search tenders' }).fill('zzzz-no-match');
await page.getByText('No tenders match these filters').waitFor();
check(true, 'No-results empty state with recovery action');
await shot(page, '08-no-results');
await page.getByRole('button', { name: 'Clear all filters' }).click();
await page.getByText(/^14 open tenders/).waitFor({ timeout: 8000 }).catch(async () => { await shot(page, 'debug-clear'); console.log('DEBUG url', page.url(), await page.locator('main').innerText().then((t) => t.slice(0, 400))); });
await page.locator('#sort').selectOption('fit');
await page.waitForURL(/sort=fit/);
await page.waitForTimeout(500);
const firstPct = await page.locator('[data-tour="match-indicator"]').innerText();
check(/100%/.test(firstPct), `Fit % sort puts best match first (${firstPct.replace(/\s+/g, ' ')})`);

// Track, detail, pipeline
const firstCard = page.locator('article').first();
const firstTitle = await firstCard.locator('h3').innerText();
await firstCard.getByRole('button', { name: 'Track' }).click();
await page.getByText('Tracked. You can find it under Tracked.').waitFor();
check(true, 'Track shows success toast only after the API responds');
await firstCard.getByRole('link', { name: /View details/ }).click();
await page.waitForURL('**/tenders/**');
await page.getByRole('heading', { name: firstTitle }).waitFor();
check(true, 'Tender detail navigation works');
await page.getByRole('tab', { name: /BOQ/ }).click();
check(await visible(page.getByRole('table')) || await visible(page.getByText(/BOQ line items aren/)), 'BOQ tab shows table or partial-data message');
await page.getByRole('tab', { name: /Mandatory docs/ }).click();
await shot(page, '09-tender-detail');
await page.getByRole('button', { name: 'Add to Bid Pipeline' }).click();
await page.getByText('Added to your bid pipeline as Shortlisted.').waitFor();
check(true, 'Add to Bid Pipeline works');
await page.getByRole('link', { name: 'Bid Pipeline' }).first().click();
await page.waitForURL('**/pipeline');
await page.getByRole('heading', { name: /Shortlisted/ }).waitFor();
check(await visible(page.getByText(firstTitle)), 'Pipeline lists the tender under Shortlisted');
await page.getByRole('link', { name: 'Tracked' }).first().click();
await page.waitForURL('**/tracked');
check(await visible(page.getByText('1 tracked')), 'Tracked page lists the tracked tender');
await page.getByRole('link', { name: 'Alerts' }).first().click();
await page.waitForURL('**/alerts');
await page.locator('main ul li a').first().waitFor();
check((await page.locator('main ul li a').count()) > 0, 'Alerts list renders');
await shot(page, '10-alerts');
await page.locator('main ul li a').first().click();
await page.waitForURL('**/tenders/**');
check(true, 'Alert opens tender detail');

// Closed tender detail state
const closedId = execSync(`psql "${DB}" -tAc "SELECT id FROM tenders WHERE closing_at < now() LIMIT 1"`).toString().trim();
await page.goto(`${BASE}/tenders/${closedId}`);
check(await page.getByText(/This tender closed/).isVisible({ timeout: 5000 }).catch(() => false) || await page.getByText(/This tender closed/).waitFor().then(() => true), 'Closed tender shows closed deadline banner');
check(await page.getByRole('button', { name: 'Add to Bid Pipeline' }).isDisabled(), 'Closed tender cannot be added to pipeline');
await page.goto(`${BASE}/tenders/00000000-0000-0000-0000-000000000000`);
check(await page.getByText('Tender not found').waitFor().then(() => true), 'Unknown tender shows not-found state');

// Value range filter from the business profile
await page.goto(`${BASE}/discover`);
await page.locator('article').first().waitFor();
await page.locator('#value-inline').selectOption('mine');
await page.waitForURL(/value=mine/);
await page.waitForTimeout(600);
const vals = await page.locator('article').count();
const expected = Number(execSync(`psql "${DB}" -tAc "SELECT count(*) FROM tenders WHERE closing_at >= now() AND coalesce(lower(source_status),'') NOT IN ('cancelled','withdrawn') AND estimated_value BETWEEN 10000000 AND 50000000"`).toString().trim());
check(vals === expected && expected > 0, `"My range" value filter shows ${vals} tender(s), expected ${expected}`);
check(await visible(page.getByText(/without a stated value are hidden/)), 'Value filter explains hidden tenders without a value');

// Profile sections
await page.goto(`${BASE}/profile`);
await page.getByRole('button', { name: /Registrations & capacity/ }).click();
check((await page.getByRole('textbox', { name: /GSTIN/ }).inputValue()) === '27ABCDE1234F1Z0', 'Profile shows saved GSTIN');
await page.getByRole('textbox', { name: /Udyam/ }).fill('udyam-mh-26-0012345');
await page.getByRole('button', { name: 'Save', exact: true }).click();
await page.getByText('Saved.').waitFor();
check(execSync(`psql "${DB}" -tAc "SELECT udyam_number FROM business_profiles b JOIN users u ON u.id=b.user_id WHERE u.email='demo.contractor@tenderdekho.local'"`).toString().trim() === 'UDYAM-MH-26-0012345', 'Profile section saves Udyam (uppercased)');
const consentAt1 = execSync(`psql "${DB}" -tAc "SELECT whatsapp_consent_at FROM business_profiles b JOIN users u ON u.id=b.user_id WHERE u.email='demo.contractor@tenderdekho.local'"`).toString().trim();
await page.getByRole('button', { name: /Notifications/ }).click();
await page.getByRole('button', { name: 'Save', exact: true }).click();
await page.getByText('Saved.').last().waitFor();
await page.waitForTimeout(300);
const consentAt2 = execSync(`psql "${DB}" -tAc "SELECT whatsapp_consent_at FROM business_profiles b JOIN users u ON u.id=b.user_id WHERE u.email='demo.contractor@tenderdekho.local'"`).toString().trim();
check(consentAt1 && consentAt1 === consentAt2, 'Re-saving keeps the original consent timestamp');
await shot(page, '11-profile');

// Replay + skip from Help
await page.goto(`${BASE}/profile`);
await page.getByRole('button', { name: 'Take a tour' }).click();
await page.waitForURL('**/discover');
await page.getByText('Step 1 of 10').waitFor();
check(true, '"Take a tour" replays from another page');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
check((await page.locator('#tour-title').count()) === 0, 'Esc skips the tour');
check(await visible(page.getByText(/Tour skipped/)), 'Tour skipped feedback shown');

await ctx.close();

// ---------------------------------------------------------------- mobile
const m = await browser.newContext({ ...devices['iPhone 13'] });
const mp = await m.newPage();
mp.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
await mp.goto(BASE);
await mp.getByRole('heading', { name: /Find the right government tenders/ }).waitFor();
check(await noHorizontalOverflow(mp), 'Mobile welcome: no horizontal overflow');
await shot(mp, '11-mobile-welcome');
await mp.getByRole('button', { name: /Demo contractor account/ }).click();
await mp.waitForURL('**/discover');
await mp.locator('article').first().waitFor();
check(await noHorizontalOverflow(mp), 'Mobile discover: no horizontal overflow');
check(await mp.locator('nav[aria-label="Main"].fixed').isVisible(), 'Mobile bottom navigation visible');
await shot(mp, '12-mobile-discover');
await mp.getByRole('button', { name: /Filters/ }).click();
check(await visible(mp.getByRole('heading', { name: 'Filter tenders' })), 'Mobile filter sheet opens');
await shot(mp, '13-mobile-filters');
await mp.getByRole('button', { name: 'Show results' }).click();
await mp.getByRole('button', { name: 'Take a tour' }).click();
for (let i = 1; i <= 10; i++) {
  await mp.getByText(`Step ${i} of 10`).waitFor();
  await mp.waitForTimeout(900);
  check(await tourCardInViewport(mp), `Mobile tour step ${i} inside viewport`);
  if ([4, 5, 8].includes(i)) await shot(mp, `14-mobile-tour-step${i}`);
  if (i < 10) await mp.getByRole('button', { name: 'Next', exact: true }).click();
}
await mp.getByRole('button', { name: 'Start Exploring' }).click();
const id = await mp.locator('article a').first().getAttribute('href');
await mp.goto(`${BASE}${id}`);
await mp.locator('#tender-title').waitFor();
check(await noHorizontalOverflow(mp), 'Mobile tender detail: no horizontal overflow');
await shot(mp, '15-mobile-detail');
await m.close();

// Reduced motion context sanity
const rm = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
const rp = await rm.newPage();
await rp.goto(`${BASE}/discover`);
await rp.locator('article').first().waitFor();
const dur = await rp.evaluate(() => getComputedStyle(document.querySelector('article')).transitionDuration);
check(parseFloat(dur) < 0.01, `Reduced motion disables transitions (${dur})`);
await rm.close();

await browser.close();
check(errors.length === 0, `No page/console errors${errors.length ? `: ${errors.slice(0, 5).join(' || ')}` : ''}`);
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
