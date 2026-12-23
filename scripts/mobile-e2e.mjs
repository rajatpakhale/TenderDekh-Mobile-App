// End-to-end check of the Expo mobile app, run on its web build at phone viewports.
// Needs: API on :4000 with ALLOW_DEMO_LOGIN=true and dev fixtures seeded, plus the preview server:
//   pnpm --filter @tenderdekho/mobile exec expo export --platform web
//   node scripts/mobile-web-preview.mjs apps/mobile/dist
//   node scripts/mobile-e2e.mjs            (resets the demo account first)
// This exercises the shared React Native code paths; it does not replace testing on Android/iOS devices.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const MR_ALERTS = 'सूचना';
// True when every word inside the Home category tiles stays on one line (no mid-word breaks) and nothing is clipped.
const tileWordsWhole = (pg) => pg.evaluate(() => {
  const bad = [];
  for (const tile of document.querySelectorAll('[role=link]')) {
    const r0 = tile.getBoundingClientRect(); if (!r0.width) continue;
    const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const re = /\S+/g; let m;
      while ((m = re.exec(n.data))) {
        const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
        const rr = range.getBoundingClientRect();
        if (tops.size > 1 || rr.right > r0.right + 1) bad.push(m[0]);
      }
    }
    if ([...tile.querySelectorAll('*')].some((e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1)) bad.push('(clipped)');
  }
  return bad;
});
const BASE = process.env.MOBILE_URL ?? 'http://localhost:8090';
const SHOTS = new URL('./screenshots/mobile/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const DB = process.env.DATABASE_URL ?? 'postgres://tenderdekho:tenderdekho@localhost:5432/tenderdekho';
execSync(`psql "${DB}" -qc "DELETE FROM users WHERE email = 'demo.contractor@tenderdekho.local'"`);

let failures = 0;
const check = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failures++; };
const visible = (loc, timeout = 8000) => loc.filter({ visible: true }).first().waitFor({ timeout }).then(() => true, () => false);
const shot = (page, name) => page.screenshot({ path: `${SHOTS}${name}.png` });
const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);


// Tab screens stay mounted on web, so a locator can match a control on a covered screen.
// tap() clicks the first match that is actually on top at its centre (what a finger would hit).
async function tap(loc, timeout = 10000) {
  const end = Date.now() + timeout;
  for (;;) {
    const n = await loc.count();
    for (let i = 0; i < n; i++) {
      const el = loc.nth(i);
      const hit = await el.evaluate((e) => {
        e.scrollIntoView({ block: 'center' });
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return !!t && (e === t || e.contains(t));
      }).catch(() => false);
      if (hit) { try { return await el.click({ timeout: 1500 }); } catch { /* covered by a screen that slid in meanwhile: look again */ } }
    }
    if (Date.now() > end) throw new Error(`tap: no uncovered match for ${loc}`);
    await new Promise((r) => setTimeout(r, 200));
  }
}

const browser = await chromium.launch();
const errors = [];
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`console: ${m.text()}`));
};

// ---------------------------------------------------------------- guest (Pixel 7)
const ctx = await browser.newContext({ ...devices['Pixel 7'] });
const page = await ctx.newPage();
watch(page);
const btn = (name) => page.getByRole('button', { name, exact: true });

await page.goto(BASE);
check(await visible(page.getByText('Find the right government tenders for your business.')), 'Welcome screen shown on first launch');
check(await visible(page.getByText("Google sign-in isn't available in the mobile app yet.")), 'Google sign-in shown disabled with an explanation');
check(await page.getByRole('button', { name: /Continue with Google/ }).isDisabled(), 'Continue with Google is disabled');
check(await noOverflow(page), 'Welcome: no horizontal overflow');
await shot(page, '01-welcome');

await tap(page.getByRole('button', { name: /Explore as Guest/ }));
check(await visible(page.getByText('New Tenders for You')), 'Guest lands on Home');
check(await visible(page.getByText('Development sample data. These are not real tenders.')), 'Sample-data banner shown');
check(await visible(page.getByRole('link', { name: /Civil/ })), 'Category grid shows API categories');
await page.waitForTimeout(800);
check(!(await page.getByText('Welcome to TenderDekho!', { exact: true }).isVisible()), 'Tour does not autostart for guests');
check(await noOverflow(page), 'Home: no horizontal overflow');
await shot(page, '02-home-guest');

// Guest protected action → sign-in prompt
await tap(page.getByRole('button', { name: /^Track / }));
check(await visible(page.getByText('Sign in to save tenders and find them later.')), 'Guest bookmark opens sign-in prompt');
await shot(page, '03-signin-prompt');
await tap(page.getByRole('button', { name: 'Not now' }));
await page.waitForTimeout(400);

{ const bad = await tileWordsWhole(page); check(bad.length === 0, `Home category tiles keep every word on one line (${bad.join(', ')})`); }
// Category tiles open the category's own page (navigation, not a filter)
const transportTotal = (await (await page.request.get(`${BASE}/api/tenders?category=transport&pageSize=1`)).json()).total;
await tap(page.getByRole('link', { name: /^Transport/ }));
check(await visible(page.getByRole('heading', { name: 'Transport', exact: true })), 'Tapping a category opens its own page');
check(await visible(page.getByText(transportTotal === 1 ? '1 open tender' : `${transportTotal} open tenders`)), `Category page shows its open-tender count (${transportTotal})`);
const cards = await page.getByTestId('route-sheet').last().getByRole('button', { name: 'View Details' }).count();
check(cards === Math.min(transportTotal, 10), `Category page lists only that category's tenders (${cards})`);
check(await page.getByRole('radio', { name: 'All', exact: true }).filter({ visible: true }).first().getAttribute('aria-checked') === 'true', 'Sub-trade row starts on All');
check(await noOverflow(page), 'Category page: no horizontal overflow');
await shot(page, '03b-category-transport');
// Inner screens keep the app header (logo, language switch, bell; no avatar) with a small Back button under it
const headerState = () => page.evaluate(() => {
  const onTop = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && (el === hit || el.contains(hit)) ? r : null; };
  const pick = (sel) => [...document.querySelectorAll(sel)].map(onTop).find(Boolean) ?? null;
  const logo = pick('[aria-label="TenderDekho"]'); const bell = pick('[role=button][aria-label^="Alerts"]');
  const lang = pick('[role=radiogroup]'); const back = pick('[role=button][aria-label="Back"]');
  const avatar = pick('[role=button][aria-label="Profile"]');
  return { logo: !!logo, bell: !!bell, lang: !!lang, back: !!back, avatar: !!avatar, bellTop: bell?.top ?? -1, backBelow: !!(back && bell && back.top >= bell.bottom - 1) };
});
// The category page is a bottom sheet over Home: it slides up to ~78% of the screen,
// goes full screen on the first scroll, and slides down on Close.
const sheetTop = () => page.evaluate(() => { const s = [...document.querySelectorAll('[data-testid=route-sheet]')].pop(); return s ? Math.round(s.getBoundingClientRect().top) : null; });
const vh = page.viewportSize().height;
const openTop = await sheetTop();
check(openTop != null && Math.abs(openTop - vh * 0.22) < 12, `Category sheet opens at about 78% of the screen (top ${openTop}px of ${vh})`);
check(await page.getByText('Explore by Category').isVisible(), 'Home stays visible behind the sheet');
await page.mouse.move(200, vh - 200);
await page.mouse.wheel(0, 300);
await page.waitForTimeout(600);
check((await sheetTop()) === 0, 'Scrolling the sheet takes it to full screen');
await shot(page, '03c-category-sheet-full');
await tap(page.getByRole('button', { name: 'Close' }));
await page.waitForTimeout(80);
const midTop = await sheetTop();
check(midTop != null && midTop > 0, `Close slides the sheet down (mid-animation top ${midTop}px)`);
check(await visible(page.getByText('New Tenders for You')), 'Close returns to an unfiltered Home');
await page.waitForTimeout(500);
check((await sheetTop()) === null, 'Sheet is gone after closing');
// Escape (web) and tapping the dimmed backdrop also close it
await tap(page.getByRole('link', { name: /^Electrical/ }));
await page.waitForTimeout(500);
await page.keyboard.press('Escape');
await page.waitForTimeout(600);
check((await sheetTop()) === null, 'Escape closes the category sheet');
await tap(page.getByRole('link', { name: /^Plumbing/ }));
await page.waitForTimeout(500);
await page.mouse.click(195, 60);
await page.waitForTimeout(600);
check((await sheetTop()) === null, 'Tapping the dimmed backdrop closes the category sheet');

// Bottom bar: Home, Search, Services, Profile (Saved lives inside Profile)
const tabNames = await page.getByRole('tab').filter({ visible: true }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
check(JSON.stringify(tabNames.filter((n) => ['Home', 'Search', 'Saved', 'Services', 'Profile'].includes(n))) === '["Home","Search","Services","Profile"]', `Bottom bar has Home, Search, Services, Profile (${tabNames.join(', ')})`);
await tap(page.getByRole('tab', { name: /Profile/ }));
await tap(page.getByRole('button', { name: /^Tracked tenders/ }));
check(await visible(page.getByText('You are browsing as a guest')), 'Profile → Saved tenders shows guest state');
await tap(page.getByRole('button', { name: 'Back' }));

// Open a tender (guest can)
await tap(page.getByRole('tab', { name: /Home/ }));
await tap(page.getByRole('button', { name: 'View Details' }));
check(await visible(page.getByText('Open official tender portal')), 'Tender detail opens for guests');
check(await visible(page.getByRole('tab', { name: 'Mandatory docs' })), 'Detail has Overview / Mandatory docs / BOQ tabs');
check(await noOverflow(page), 'Tender detail: no horizontal overflow');
const h3 = await headerState();
check(h3.logo && h3.bell && h3.back && !h3.avatar, 'Tender detail keeps the app header with Back below it');
await shot(page, '04-tender-detail-guest');
await tap(page.getByRole('button', { name: 'Back' }));

// Marathi switch keeps the screen
await tap(page.getByRole('radio', { name: /Marathi/ }));
check(await visible(page.getByText('तुमच्यासाठी नवीन निविदा')), 'Marathi switch translates Home in place');
check(await noOverflow(page), 'Home (Marathi): no horizontal overflow');
await shot(page, '05-home-marathi');
await tap(page.getByRole('radio', { name: 'English' }));
await page.getByText('New Tenders for You').waitFor();

// ---------------------------------------------------------------- demo sign-in + onboarding
await tap(page.getByRole('tab', { name: /Profile/ }));
await tap(page.getByRole('button', { name: 'Sign in to continue' }));
await tap(page.getByRole('button', { name: /Demo contractor account/ }));
check(await visible(page.getByText('Tell us about you and your firm')), 'Demo sign-in leads to onboarding step 1');

// Validation on empty step 1
await tap(btn('Continue'));
check(await visible(page.getByText('Some fields need attention.')), 'Empty step 1 shows validation');
await shot(page, '06-onboarding-errors');

const fill = async (label, value) => {
  // Screens below stay mounted on web: fill the copy of the field that is actually on top.
  const all = page.getByLabel(label, { exact: true });
  const end = Date.now() + 10000;
  for (;;) {
    for (let i = 0, n = await all.count(); i < n; i++) {
      const f = all.nth(i);
      const top = await f.evaluate((e) => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const t = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && (e === t || e.contains(t)); }).catch(() => false);
      if (top) return f.fill(value);
    }
    if (Date.now() > end) throw new Error(`fill: no uncovered field ${label}`);
    await new Promise((r) => setTimeout(r, 200));
  }
};
await fill('Full name', 'Demo Contractor');
await fill('Mobile / WhatsApp number', '9876543210');
await tap(page.getByRole('button', { name: /^District/ }));
await tap(page.getByRole('radio', { name: 'Pune', exact: true }));
await tap(page.getByRole('radio', { name: '3–5 years' }));
await fill('Firm or business name', 'Sahyadri Infra Works');
await tap(page.getByRole('button', { name: /^Firm type/ }));
await tap(page.getByRole('radio', { name: /Proprietor/ }));
await fill('PIN code', '411001');
await tap(btn('Continue'));
check(await visible(page.getByText('Registrations & capacity')), 'Step 2 (optional) reached');
await tap(btn('Skip this step'));
check(await visible(page.getByText('What kind of work are you looking for?')), 'Step 3 reached');
await tap(page.getByRole('checkbox', { name: /Civil/ }));
await shot(page, '07-onboarding-step3');
await tap(btn('Complete Setup'));
check(await visible(page.getByText('New Tenders for You'), 12000), 'Completing setup lands on Home');

// ---------------------------------------------------------------- guided tour
check(await visible(page.getByText('Welcome to TenderDekho!', { exact: true })), 'Tour autostarts after onboarding');
await shot(page, '08-tour-welcome');
await tap(btn('Next'));
check(await visible(page.getByText('Search for tenders', { exact: true })), 'Tour step 2: search');
await tap(btn('Back'));
check(await visible(page.getByText('Welcome to TenderDekho!', { exact: true })), 'Tour Back returns to step 1');
for (let i = 0; i < 8; i++) {
  const finish = btn('Start exploring');
  if (await finish.isVisible()) break;
  await tap(btn('Next'));
  await page.waitForTimeout(350);
  if (i === 2) await shot(page, '09-tour-card');
}
check(await visible(btn('Start exploring')), 'Tour reaches the final step');
await tap(btn('Start exploring'));
await page.waitForTimeout(500);
check(!(await page.getByText("You're ready to explore!").isVisible()), 'Tour closes on finish');
await page.reload();
await page.getByText('New Tenders for You').waitFor();
await page.waitForTimeout(1500);
check(!(await page.getByText('Welcome to TenderDekho!', { exact: true }).isVisible()), 'Tour does not restart after reload');

// ---------------------------------------------------------------- track + pipeline
await tap(page.getByRole('button', { name: /^Track / }));
check(await visible(page.getByText('Tracked. Find it in Profile → Saved tenders.')), 'Tracking shows a confirmation after success');
await tap(page.getByRole('tab', { name: /Profile/ }));
await tap(page.getByRole('button', { name: /^Tracked tenders/ }));
check(await visible(page.getByText('1 tracked tender')), 'Profile → Saved tenders lists the tracked tender');
await tap(page.getByRole('button', { name: 'View Details' }));
await tap(page.getByRole('button', { name: 'Add to Bid Pipeline' }));
check(await visible(page.getByText('Added to your bid pipeline as Shortlisted.')), 'Add to pipeline confirmed');
check(await visible(page.getByText('Pipeline: Shortlisted')), 'Detail shows pipeline state');
await tap(page.getByRole('button', { name: 'Back' }));
await tap(page.getByRole('tab', { name: 'Bid Pipeline' }));
check(await visible(page.getByText('Shortlisted')), 'Pipeline view shows Shortlisted');
await shot(page, '10-pipeline');
await tap(page.getByRole('button', { name: 'Back' }));
check(await visible(page.getByText('Saved tenders')), 'Back from Saved returns to Profile');

// ---------------------------------------------------------------- alerts, services, profile
await tap(page.getByRole('button', { name: /^Alerts/ }));
check(await visible(page.getByText("Alerts appear in the app only. Push, SMS and WhatsApp delivery aren't available yet.")), 'Alerts screen with honest delivery note');
await shot(page, '11-alerts');
await tap(page.getByRole('button', { name: 'Back' }));

await tap(page.getByRole('tab', { name: /Services/ }));
check(await visible(page.getByText('Browse tenders by the type of work you do.')), 'Services lists categories');
await tap(page.getByRole('link', { name: /^All Civil/ }));
check(await visible(page.getByRole('heading', { name: 'Civil & infrastructure', exact: true })), 'Services category opens the same category sheet');
await shot(page, '12-category-from-services');
await tap(page.getByRole('button', { name: 'Close' }));
await page.waitForTimeout(500);
check(await visible(page.getByText('Browse tenders by the type of work you do.')), 'Closing the sheet returns to Services');

await tap(page.getByRole('tab', { name: /Profile/ }));
check(await visible(page.getByText('Sahyadri Infra Works')), 'Profile shows firm');
await tap(page.getByRole('button', { name: /^Registrations & capacity/ }));
await fill('GSTIN', '27AAAAA0000A1Z5');
await tap(btn('Save'));
const gstErr = await visible(page.getByText("This GSTIN's last character doesn't match. Check for a typing mistake."), 4000);
check(gstErr, 'Invalid GSTIN checksum is rejected on save');
await page.getByLabel('GSTIN', { exact: true }).fill('');
await tap(btn('Save'));
check(await visible(page.getByText('Saved.')), 'Section save confirmed');
check(await noOverflow(page), 'Profile: no horizontal overflow');
await shot(page, '13-profile');

// ---------------------------------------------------------------- small phone + Marathi
const small = await browser.newContext({ ...devices['iPhone SE'], storageState: await ctx.storageState() });
const sp = await small.newPage();
watch(sp);
await sp.goto(`${BASE}/`);
await sp.getByText('New Tenders for You').waitFor({ timeout: 10000 });
await tap(sp.getByRole('radio', { name: /Marathi/ }));
await sp.waitForTimeout(600);
check(await noOverflow(sp), 'iPhone SE Marathi Home: no horizontal overflow');
{ const bad = await tileWordsWhole(sp); check(bad.length === 0, `iPhone SE Marathi: category tiles keep every word on one line (${bad.join(', ')})`); }
const fits = (label) => sp.evaluate((l) => [...document.querySelectorAll('[role=button]')].filter((e) => (e.getAttribute('aria-label') ?? '').startsWith(l))
  .some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth; }), label);
check(await fits(MR_ALERTS), 'iPhone SE Marathi: header bell fully on screen');
check(!(await sp.evaluate(() => [...document.querySelectorAll('[role=button][aria-label="प्रोफाइल"]')].some((e) => e.getBoundingClientRect().width > 0))), 'Header has no profile avatar (Profile is in the tab bar)');
await sp.screenshot({ path: `${SHOTS}14-se-home-marathi.png` });
await tap(sp.getByRole('button', { name: /तपशील/ }));
await sp.waitForTimeout(800);
check(await noOverflow(sp), 'iPhone SE Marathi tender detail: no horizontal overflow');
check(await fits(MR_ALERTS) && await fits('मागे'), 'iPhone SE Marathi detail: bell and Back fully on screen');
await sp.screenshot({ path: `${SHOTS}15-se-detail-marathi.png` });
await small.close();

// ---------------------------------------------------------------- sign out
await tap(page.getByRole('button', { name: 'Sign out' }));
await tap(page.getByRole('button', { name: 'Sign out' }).last());
check(await visible(page.getByText('Find the right government tenders for your business.')), 'Sign out returns to Welcome');

check(errors.length === 0, `No page errors${errors.length ? `:\n  ${errors.join('\n  ')}` : ''}`);
await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nAll mobile checks passed');
process.exit(failures ? 1 : 0);
