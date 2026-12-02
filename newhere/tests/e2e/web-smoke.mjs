/**
 * End-to-end smoke test against the exported web build (guest / local mode, synthetic data).
 * Covers: splash → welcome → intro → onboarding → journey generation → task completion →
 * persistence after reload → language switch → knowledge search → emergency page (offline content).
 *
 *   pnpm --filter @newhere/mobile export:web && node tests/e2e/web-smoke.mjs
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { serve } from './serve.mjs';

// Resolved via CommonJS so a globally installed Playwright (NODE_PATH) works as well as a local one.
const { chromium } = createRequire(import.meta.url)('playwright');

const here = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(here, '../../apps/mobile/dist');
const PORT = 8765;
const BASE = `http://localhost:${PORT}`;
const SHOTS = process.env.E2E_SCREENSHOTS;

const server = await serve(DIST, PORT);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

let step = 0;
const ok = (msg) => console.log(`ok ${++step} - ${msg}`);
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${String(step).padStart(2, '0')}-${name}.png` });
const tid = (id) => page.getByTestId(id);
const click = async (id) => {
  await tid(id).first().click();
};

try {
  await page.goto(BASE);
  await tid('splash').waitFor({ timeout: 15000 });
  ok('splash screen with wordmark is shown');
  await shot('splash');

  await tid('welcome-screen').waitFor({ timeout: 10000 });
  await page.getByText('Your new life starts here.').first().waitFor();
  ok('welcome screen with slogan');
  await shot('welcome');

  await click('welcome-get-started');
  await tid('intro-screen').waitFor();
  await click('intro-next');
  ok('intro carousel advances');
  await click('intro-skip');

  await tid('onboarding-screen').waitFor();
  await click('onboarding-language-en');
  await click('onboarding-next');
  await click('situation-just_arrived');
  await click('onboarding-next');
  await click('purpose-study');
  await click('onboarding-next');
  await click('citizenship-third_country');
  await click('visa-yes');
  await click('permit-no');
  await shot('onboarding-residence');
  await click('onboarding-next');
  await click('state-select');
  await click('state-HE');
  await tid('city-input').fill('Darmstadt');
  await click('onboarding-next');
  const today = new Date();
  const moveIn = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3);
  const iso = `${moveIn.getFullYear()}${String(moveIn.getMonth() + 1).padStart(2, '0')}${String(moveIn.getDate()).padStart(2, '0')}`;
  await tid('date-moveIn').fill(iso);
  await shot('onboarding-dates');
  await click('onboarding-next');
  await click('progress-hasHousing-yes');
  await click('progress-registeredAddress-no');
  await click('onboarding-next');
  await click('goal-german');
  await click('onboarding-next');
  const result = page.getByText(/We mapped \d+ steps for you/);
  await result.waitFor();
  const resultText = await result.innerText();
  ok(`onboarding completed – "${resultText}"`);
  await shot('onboarding-result');

  await click('onboarding-open-plan');
  await tid('journey-screen').waitFor();
  await tid('task-register_address').waitFor();
  await tid('task-apply_residence_permit').waitFor();
  ok('journey contains registration and residence permit tasks for a non-EU student');
  await shot('journey');

  // Landlord confirmation first (dependency), then registration
  await click('task-get_landlord_confirmation');
  await tid('task-detail').waitFor();
  await click('task-mark-done');
  await page
    .getByText(/One step closer to home\.|Milestone reached/)
    .first()
    .waitFor();
  ok('task can be marked as done (with confirmation)');
  await page.goBack();

  await click('task-register_address');
  await tid('task-deadline').waitFor();
  const deadlineText = await tid('task-deadline').innerText();
  if (!/Legal deadline/.test(deadlineText) || !/days? left/.test(deadlineText)) throw new Error(`deadline not computed: ${deadlineText}`);
  ok('legal registration deadline is computed from the move-in date');
  await tid('task-local').getByText('Book an appointment: registration & passports').waitFor();
  ok('verified Darmstadt appointment link is shown for users in the pilot city');
  await click('task-doc-0');
  await tid('task-detail')
    .getByText(/1 of 3 ready/)
    .waitFor();
  ok('document checklist can be ticked off');
  await shot('task-register');
  await click('task-change-status');
  await click('status-option-waiting_appointment');
  await tid('task-detail').getByText('Waiting for appointment').first().waitFor();
  ok('status can be changed via bottom sheet');
  await page.goBack();

  const progressBefore = await tid('journey-progress-text').innerText();
  await page.reload();
  await tid('journey-screen').waitFor({ timeout: 15000 });
  const progressAfter = await tid('journey-progress-text').innerText();
  if (progressBefore !== progressAfter) throw new Error(`progress changed after reload: ${progressBefore} vs ${progressAfter}`);
  await click('journey-filter-all');
  await tid('task-register_address').getByText('Waiting for appointment').waitFor();
  ok(`data persists after reload (${progressAfter})`);

  await click('tab-home');
  await tid('home-next-action').waitFor();
  await tid('home-progress').waitFor();
  ok('home dashboard shows progress and next best action');
  await shot('home');

  await click('qa-qaAskAi').catch(() => undefined);
  if (
    await tid('ask-screen')
      .isVisible()
      .catch(() => false)
  )
    throw new Error('planned quick action must not navigate');
  ok('planned features are disabled and labelled');

  await click('tab-explore');
  await tid('explore-search').fill('Anmeldung');
  await tid('article-guide-buergeramt').waitFor();
  await click('article-guide-buergeramt');
  await tid('article-detail').getByText('Official sources').waitFor();
  await tid('article-detail').getByText('Editorial draft – awaiting expert review').waitFor();
  ok('knowledge search finds authority guide with sources and review status');
  await shot('article');
  await page.goBack();

  await click('tab-ask');
  await click('hub-letters');
  await tid('letters-search').fill('Bescheid');
  await tid('letters-screen').getByText('Official decision by an authority').waitFor();
  ok('letter helper glossary search works');
  await page.goBack();
  await click('hub-phrases');
  await tid('phrases-screen').getByText('Ich möchte meinen Wohnsitz anmelden.').waitFor();
  ok('phrasebook shows German sentences with translations');
  await page.goBack();
  await click('hub-help');
  await tid('help-telefonseelsorge')
    .getByText(/0800 111 0 111/)
    .waitFor();
  ok('verified helplines are listed');
  await page.goBack();
  await click('hub-documents');
  await click('documents-add');
  await click('doc-type-residence_permit');
  const exp = new Date(today.getFullYear() + 1, today.getMonth(), 15);
  await tid('document-expiry').fill(`${exp.getFullYear()}${String(exp.getMonth() + 1).padStart(2, '0')}15`);
  await click('document-save');
  await tid('documents-screen').getByText('Residence permit').first().waitFor();
  ok('documents with expiry date can be added (reminder created)');
  await page.goto(`${BASE}/reminders`);
  await tid('reminders-screen')
    .getByText(/Expiry: Residence permit/)
    .waitFor();
  ok('document expiry created a reminder');
  await page.goto(`${BASE}/profile`);

  await click('tab-profile');
  await click('profile-settings');
  await click('settings-language-de');
  await tid('settings-screen').getByText('Sprache').waitFor();
  await page.goBack();
  await tid('tab-journey').getByText('Mein Weg').waitFor();
  ok('language switch to German updates the UI immediately');
  await click('tab-journey');
  await shot('journey-de');

  await page.goto(`${BASE}/settings`);
  await click('settings-language-ar');
  await page.waitForFunction(() => document.documentElement.dir === 'rtl');
  await page.goBack();
  await tid('tab-ask').getByText('مساعدة').waitFor();
  ok('Arabic UI with right-to-left layout');
  await page.goto(`${BASE}/settings`);
  await click('settings-language-uk');
  await page.goBack();
  await tid('tab-ask').getByText('Допомога').waitFor();
  ok('Ukrainian UI');

  await page.goto(`${BASE}/emergency`);
  await tid('emergency-screen').getByText('116117', { exact: true }).waitFor();
  ok('emergency numbers are available without login');

  if (errors.length) throw new Error(`page errors: ${errors.join(' | ')}`);
  console.log(`\nALL ${step} E2E CHECKS PASSED`);
} catch (e) {
  await page.screenshot({ path: resolve(here, 'failure.png') }).catch(() => undefined);
  console.error(`not ok - ${e.message}`);
  if (errors.length) console.error('page errors:', errors);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
