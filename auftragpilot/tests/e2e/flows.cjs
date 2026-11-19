/* eslint-disable @typescript-eslint/no-require-imports -- Playwright wird global bereitgestellt (CommonJS) */
/**
 * Erweiterte E2E-Abläufe: Demo-Telefonie, Angebote, Einladung, Mandantentrennung,
 * Datenexport, Benachrichtigungen, Adminbereich.
 * Aufruf: BASE_URL=http://localhost:3000 node tests/e2e/flows.cjs [screenshot-dir]
 */
const { chromium } = require("playwright");
const { randomUUID } = require("node:crypto");
const { execSync } = require("node:child_process");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.argv[2];
const pw = "E2eTestPasswort123";
const step = (n) => console.log(`✓ ${n}`);

async function register(page, name, email, company) {
  await page.goto(`${BASE}/registrieren`, { waitUntil: "load" });
  await page.getByLabel("Ihr Name").fill(name);
  await page.getByLabel("E-Mail-Adresse").fill(email);
  await page.getByLabel("Passwort").fill(pw);
  await page.locator("#acceptTerms").click();
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  if (company) {
    await page.waitForURL("**/onboarding");
    await page.getByLabel("Betriebsname").fill(company);
    await page.getByLabel("Telefonnummer").fill("+49 30 1111111");
    await page.getByRole("button", { name: "Betrieb anlegen und starten" }).click();
    await page.waitForURL("**/dashboard?willkommen=1");
  }
}

async function main() {
  const browser = await chromium.launch();
  const ownerCtx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ownerCtx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
  const ownerEmail = `owner-${randomUUID().slice(0, 8)}@example.test`;
  const memberEmail = `member-${randomUUID().slice(0, 8)}@example.test`;
  try {
    await register(page, "Olga Owner", ownerEmail, "Owner Sanitär GmbH");
    step("Betrieb A registriert");

    // Demo-Telefonie einrichten und Notfall simulieren (echter HTTP-Webhook)
    await page.goto(`${BASE}/assistent`, { waitUntil: "load" });
    await page.getByText("Aktuell ist kein Anbieter verbunden.").waitFor();
    await page.getByRole("button", { name: "Einrichten" }).click();
    await page.getByText("Signatur-Secret – wird nur jetzt angezeigt").waitFor();
    await page.getByText("Demo-Modus – keine echte Telefonie").waitFor();
    step("Demo-Telefonie eingerichtet, Secret einmalig angezeigt");
    await page.getByRole("button", { name: "Notfall" }).click();
    await page.getByText("Demo-Anruf verarbeitet.").waitFor({ timeout: 45000 });
    await page.getByRole("button", { name: "Verpasster Anruf" }).click();
    await page.getByText("Demo-Anruf verarbeitet.").nth(0).waitFor({ timeout: 45000 });
    await page.reload();
    await page.getByText("Verarbeitet").first().waitFor();
    step("Signierte Demo-Anrufe über HTTP verarbeitet, Protokoll sichtbar");
    await shot(page, "10-assistent");

    await page.goto(`${BASE}/anrufe`, { waitUntil: "load" });
    await page.getByText("Demo-Anrufer Notfall").waitFor();
    await page.goto(`${BASE}/rueckrufe`, { waitUntil: "load" });
    await page.getByText("Verpassten Anruf zurückrufen").waitFor();
    step("Anruf in Liste, Rückruf für verpassten Anruf automatisch angelegt");

    // Assistent speichern
    await page.goto(`${BASE}/assistent`, { waitUntil: "load" });
    await page.getByRole("button", { name: "Frage hinzufügen" }).click();
    await page.locator("#faq-q-0").fill("Haben Sie einen Notdienst?");
    await page.locator("#faq-a-0").fill("Ja, werktags bis 20 Uhr.");
    await page.getByRole("button", { name: "Einstellungen speichern" }).click();
    await page.getByText("Einstellungen gespeichert.").waitFor();
    step("Assistent-Einstellungen inkl. FAQ gespeichert");

    // Notifications: neue Anrufe aus Telefonie
    await page.goto(`${BASE}/benachrichtigungen`, { waitUntil: "load" });
    await page.getByText(/Neuer Anruf|Verpasster Anruf/).first().waitFor();
    step("Benachrichtigungen für eingegangene Anrufe");

    // Angebot erfassen + Entwurf
    await page.goto(`${BASE}/angebote?neu=1`, { waitUntil: "load" });
    const d = page.getByRole("dialog");
    await d.getByRole("textbox", { name: /^Kunde/ }).fill("Familie Angebot");
    await d.getByRole("textbox", { name: /^Bezeichnung/ }).fill("Neue Gastherme");
    await d.getByRole("textbox", { name: /^Betrag/ }).fill("8.450,00");
    await d.getByRole("button", { name: "Speichern" }).click();
    await page.getByText("Angebot erfasst.").waitFor();
    await page.getByText("8.450,00 €", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Entwurf vorbereiten" }).click();
    await page.getByText("Nachfass-Entwurf (nicht versendet)").waitFor();
    step("Angebot erfasst, Nachfass-Entwurf (ohne Versand) erstellt");

    // Einladung
    await page.goto(`${BASE}/einstellungen/team`, { waitUntil: "load" });
    await page.getByLabel("E-Mail-Adresse").fill(memberEmail);
    await page.getByRole("button", { name: "Einladen" }).click();
    const link = await page.getByRole("textbox", { name: "Einladungslink" }).inputValue();
    step("Einladungslink erzeugt (E-Mail nicht konfiguriert)");

    // Datenexport
    const [download] = await Promise.all([page.waitForEvent("download"), page.goto(`${BASE}/einstellungen/datenschutz`).then(() => page.getByRole("link", { name: "Export herunterladen" }).click())]);
    const exportPath = await download.path();
    const data = JSON.parse(require("node:fs").readFileSync(exportPath, "utf8"));
    if (!data.calls?.length || !data.offers?.length) throw new Error("Export unvollständig");
    if (JSON.stringify(data).includes("token_hash\":\"")) throw new Error("Export enthält Token-Hashes");
    step(`Datenexport (${data.calls.length} Anrufe, ${data.offers.length} Angebote)`);

    // Lead-URL von Betrieb A merken
    await page.goto(`${BASE}/leads`, { waitUntil: "load" });
    const leadHref = await page.locator('a[href^="/leads/"]').filter({ hasNotText: "Neuer Lead" }).first().getAttribute("href");

    // Mitarbeiter nimmt Einladung an
    const memberCtx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    const m = await memberCtx.newPage();
    await m.goto(link, { waitUntil: "load" });
    await m.getByRole("link", { name: "Konto erstellen und beitreten" }).click();
    await m.getByLabel("Ihr Name").fill("Max Mitarbeiter");
    await m.getByLabel("Passwort").fill(pw);
    await m.locator("#acceptTerms").click();
    await m.getByRole("button", { name: "Konto erstellen" }).click();
    await m.waitForURL("**/einladung/**");
    await m.getByRole("button", { name: "Einladung annehmen" }).click();
    await m.waitForURL("**/dashboard?willkommen=1");
    await m.getByText("Owner Sanitär GmbH").first().waitFor();
    step("Mitarbeiter registriert und Einladung angenommen");
    await m.goto(`${BASE}${leadHref}`, { waitUntil: "load" });
    if (await m.getByRole("button", { name: "Löschen" }).count()) throw new Error("Mitarbeiter sieht Löschen-Button");
    await m.goto(`${BASE}/abonnement`, { waitUntil: "load" });
    await m.waitForURL("**/dashboard?fehler=keine-berechtigung");
    step("Rollen: Mitarbeiter ohne Lösch- und Abo-Rechte");

    // Fremder Betrieb B darf Daten von A nicht sehen
    const otherCtx = await browser.newContext();
    const o = await otherCtx.newPage();
    await register(o, "Fritz Fremd", `fremd-${randomUUID().slice(0, 8)}@example.test`, "Fremd Heizung GmbH");
    await o.goto(`${BASE}${leadHref}`);
    await o.getByText("Seite nicht gefunden").waitFor();
    // Hinweis: Wegen Streaming (loading.tsx) liefert Next.js hier HTTP 200 mit Not-Found-Inhalt.
    const html = await o.content();
    if (html.includes("Max Demo") || html.includes("23125099")) throw new Error("Fremde Lead-Daten im HTML!");
    await o.goto(`${BASE}/anrufe`, { waitUntil: "load" });
    if (await o.getByText("Demo-Anrufer Notfall").count()) throw new Error("Fremde Anrufe sichtbar!");
    step("Mandantentrennung: fremder Betrieb sieht „nicht gefunden“, keine Daten im HTML, keine Anrufe");
    const ex = await o.request.get(`${BASE}/api/export`);
    const exData = await ex.json();
    if ((exData.calls ?? []).length !== 0) throw new Error("Export von B enthält Daten");
    step("Export von Betrieb B enthält keine Daten von A");

    // Admin: ohne Recht kein Zugriff
    await o.goto(`${BASE}/admin`);
    await o.waitForURL("**/dashboard?fehler=keine-berechtigung");
    step("Adminbereich ohne Plattform-Admin-Recht gesperrt");
    execSync(`npx tsx scripts/grant-admin.mts ${ownerEmail}`, { stdio: "pipe" });
    await page.goto(`${BASE}/admin`, { waitUntil: "load" });
    await page.getByText("Plattform-Übersicht").waitFor();
    await page.goto(`${BASE}/admin/betriebe`, { waitUntil: "load" });
    await page.getByText("Fremd Heizung GmbH").first().waitFor();
    await shot(page, "11-admin-betriebe");
    step("Plattform-Admin sieht Betriebsübersicht");

    // Abonnement: Stripe nicht verbunden → klar gekennzeichnet
    await page.goto(`${BASE}/abonnement`, { waitUntil: "load" });
    await page.getByText("Zahlungen nicht verbunden").waitFor();
    await page.getByRole("meter", { name: "Anrufe" }).waitFor();
    await shot(page, "12-abonnement");
    step("Abonnement: Stripe als nicht verbunden gekennzeichnet, Nutzung sichtbar");

    await page.goto(`${BASE}/einstellungen/integrationen`, { waitUntil: "load" });
    await page.getByText("Geplante Erweiterung").waitFor();
    await shot(page, "13-integrationen");
    step("Integrationsübersicht mit ehrlichen Statusangaben");

    if (errors.length) { console.log("Browserfehler:", errors); process.exitCode = 1; }
    else console.log("\nErweiterte E2E-Abläufe erfolgreich.");
  } catch (e) {
    console.error("✗ Fehler:", e.message);
    await shot(page, "fehler-flows");
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
main();
