/**
 * End-to-end check in real browsers (Playwright + Chromium):
 *   customer registers on an iPhone → staff scans the customer's QR with a (fake) camera → stamp
 *   arrives live on the customer card → card filled to 10/10 → reward redeemed → new round.
 *
 * Usage (server must run with DEMO_MODE=true and ADMIN_USERNAME/ADMIN_PASSWORD):
 *   BASE_URL=http://localhost:8787 ADMIN_USER=admin ADMIN_PASS=... OUT_DIR=/tmp/e2e node e2e/flow.cjs
 * Needs ffmpeg (turns the QR screenshot into a fake camera feed).
 */
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const { mkdirSync } = require('fs');
const { join } = require('path');

const BASE = process.env.BASE_URL ?? 'http://localhost:8787';
const OUT = process.env.OUT_DIR ?? join(__dirname, 'out');
const ADMIN = { user: process.env.ADMIN_USER ?? 'admin', pass: process.env.ADMIN_PASS };
mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok });
  console.log(`${ok ? '✔' : '✘'} ${name}${extra ? ` – ${extra}` : ''}`);
};
const watchErrors = (page, list) => {
  page.on('pageerror', (e) => list.push(String(e)));
  // 401 before login and 409 for the duplicate warning are expected API answers, not errors.
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource: the server responded with a status of (401|409)/.test(m.text()) && list.push(m.text()));
};

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  /* ---------- customer registers ---------- */
  const cctx = await browser.newContext({ ...devices['iPhone 15 Pro'] });
  const customer = await cctx.newPage();
  watchErrors(customer, errors);
  await customer.goto(BASE);
  await customer.getByRole('button', { name: 'Meine Karte erstellen' }).waitFor();
  await customer.screenshot({ path: join(OUT, '01-onboarding.png') });
  await customer.getByRole('button', { name: 'Meine Karte erstellen' }).click();
  await customer.getByText('An der Kasse vorzeigen').waitFor();
  await customer.waitForTimeout(2200);
  const startText = await customer.locator('.wallet-card p[aria-live="polite"]').textContent();
  check('demo card starts at 1 / 10', /1\s*\/\s*10/.test(startText ?? ''), startText);
  const filled = await customer.locator('.stamp-bowl').count();
  check('exactly one stamp is filled, nine are empty', filled === 1, `${filled} filled`);
  const overflow = await customer.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('no horizontal scrolling on iPhone', overflow === 0);
  await customer.screenshot({ path: join(OUT, '02-card.png'), fullPage: true });

  /* ---------- QR → fake camera ---------- */
  const qr = customer.locator('svg[aria-label^="QR-Code der Mitgliedskarte"]');
  await qr.waitFor();
  await qr.screenshot({ path: join(OUT, 'qr.png') });
  const y4m = join(OUT, 'camera.y4m');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-loop', '1', '-i', join(OUT, 'qr.png'), '-vf', 'scale=420:420,pad=1280:720:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p', '-t', '3', '-r', '10', y4m]);

  /* ---------- staff scans and stamps ---------- */
  const staffBrowser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`] });
  const sctx = await staffBrowser.newContext({ ...devices['Pixel 7'], permissions: ['camera'] });
  const staff = await sctx.newPage();
  watchErrors(staff, errors);
  await staff.goto(`${BASE}/staff`);
  await staff.getByLabel('Benutzername').fill(ADMIN.user);
  await staff.getByLabel('Passwort').fill(ADMIN.pass);
  await staff.getByRole('button', { name: 'Anmelden' }).click();
  await staff.getByRole('button', { name: 'Karte scannen' }).click();
  await staff.getByText('QR geprüft').waitFor({ timeout: 15000 });
  check('staff camera scan identifies the customer', true);
  await staff.screenshot({ path: join(OUT, '03-staff-customer.png') });
  const t0 = Date.now();
  await staff.getByRole('button', { name: '+1 Stempel' }).click();
  await staff.getByText('Stempel vergeben').waitFor();
  await staff.screenshot({ path: join(OUT, '04-staff-stamped.png') });

  /* ---------- customer sees it live ---------- */
  await customer.getByText('Yay! Dein neuer Stempel ist da.').waitFor({ timeout: 8000 });
  check('customer receives the stamp live', true, `${Date.now() - t0} ms`);
  await customer.waitForTimeout(350);
  await customer.screenshot({ path: join(OUT, '05-customer-toast.png') });
  await customer.waitForTimeout(1200);
  const body = await customer.getByText('2 von 10 – nur noch 8 Bowls bis zu deiner Gratis-Bowl!').count();
  check('toast shows "2 von 10 – nur noch 8 Bowls"', body > 0);

  /* ---------- duplicate guard in the staff UI ---------- */
  await staff.getByRole('button', { name: '+1 Stempel' }).click();
  await staff.getByText('Schon gestempelt?').waitFor();
  check('second stamp within the duplicate window asks for confirmation', true);
  await staff.screenshot({ path: join(OUT, '06-staff-duplicate.png') });
  await staff.getByRole('button', { name: 'Ja, stempeln' }).click();
  await staff.getByText('Jetzt 3 / 10').waitFor();

  /* ---------- fill to 10 via API (same staff session) ---------- */
  const cardId = (await customer.evaluate(() => JSON.parse(localStorage.getItem('mb.loyalty.card') ?? '{}').cardId)) ?? '';
  for (let i = 0; i < 2; i++) {
    const r = await sctx.request.post(`${BASE}/api/staff/cards/${cardId}/stamps`, {
      headers: { 'X-Requested-With': 'morberry' },
      data: { quantity: i === 0 ? 5 : 2, confirmDuplicate: true, idempotencyKey: `e2e-${Date.now()}-${i}` },
    });
    if (!r.ok()) throw new Error(`stamp via API failed: ${r.status()}`);
  }
  await customer.getByText('YOU DID IT!').waitFor({ timeout: 8000 });
  await customer.getByText('Geschafft! Deine Gratis-Bowl wartet auf dich.').waitFor();
  check('10 / 10 unlocks the reward (YOU DID IT!)', true);
  await customer.waitForTimeout(500);
  await customer.screenshot({ path: join(OUT, '07-customer-unlocked.png') });
  await customer.waitForTimeout(1600);
  await customer.screenshot({ path: join(OUT, '08-customer-unlocked-full.png'), fullPage: true });

  /* ---------- redeem in the staff UI ---------- */
  await staff.reload();
  await staff.getByPlaceholder(/Mitgliedsnummer/).fill(cardId);
  await staff.getByRole('button', { name: 'Suchen' }).click();
  await staff.getByRole('button', { name: 'Gratis-Bowl einlösen' }).click();
  await staff.screenshot({ path: join(OUT, '09-staff-redeem-confirm.png') });
  await staff.getByRole('button', { name: 'Einlösen', exact: true }).click();
  await staff.getByText('Belohnung eingelöst', { exact: true }).waitFor();
  await staff.screenshot({ path: join(OUT, '10-staff-redeemed.png') });
  const again = await sctx.request.post(`${BASE}/api/staff/cards/${cardId}/redeem`, { headers: { 'X-Requested-With': 'morberry' }, data: { idempotencyKey: `e2e-again-${Date.now()}` } });
  check('a reward cannot be redeemed twice', again.status() === 409);

  await customer.getByText('Guten Appetit!').waitFor({ timeout: 8000 });
  await customer.waitForTimeout(1500);
  const round = await customer.locator('.wallet-card p[aria-live="polite"]').textContent();
  check('new round starts at 0 / 10', /0\s*\/\s*10/.test(round ?? ''), round);
  await customer.screenshot({ path: join(OUT, '11-customer-new-round.png'), fullPage: true });

  /* ---------- admin ---------- */
  const actx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
  const admin = await actx.newPage();
  watchErrors(admin, errors);
  await admin.goto(`${BASE}/admin`);
  await admin.getByLabel('Benutzername').fill(ADMIN.user);
  await admin.getByLabel('Passwort').fill(ADMIN.pass);
  await admin.getByRole('button', { name: 'Anmelden' }).click();
  await admin.getByText('Registrierte Kunden').waitFor();
  await admin.screenshot({ path: join(OUT, '12-admin-overview.png') });
  await admin.getByRole('button', { name: 'Kunden', exact: true }).click();
  await admin.getByRole('button', { name: cardId.replace(/(\d{4})(\d{4})/, '$1 $2') }).click();
  await admin.getByText('Stempel- und Belohnungshistorie').waitFor();
  await admin.screenshot({ path: join(OUT, '13-admin-customer.png') });
  await admin.getByRole('button', { name: 'Kampagne' }).click();
  await admin.getByText('Belohnung', { exact: true }).waitFor();
  await admin.screenshot({ path: join(OUT, '14-admin-campaign.png'), fullPage: true });
  await admin.getByRole('button', { name: 'Protokoll' }).click();
  await admin.getByText('Belohnung eingelöst').first().waitFor();
  await admin.screenshot({ path: join(OUT, '15-admin-audit.png') });

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await staffBrowser.close();
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
