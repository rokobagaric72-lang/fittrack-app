/* eslint-disable @typescript-eslint/no-require-imports -- Playwright wird global bereitgestellt (CommonJS) */
/**
 * End-to-End-Smoke-Test (Playwright) gegen eine laufende Instanz.
 * Aufruf: BASE_URL=http://localhost:3000 node tests/e2e/smoke.cjs [screenshot-dir]
 * Voraussetzung: lokales Supabase ohne E-Mail-Bestätigung (Standard bei `npm run db:start`).
 */
const { chromium } = require("playwright");
const { randomUUID } = require("node:crypto");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const shots = process.argv[2];
const email = `e2e-${randomUUID().slice(0, 8)}@example.test`;
const password = "E2eTestPasswort123";

async function main() {
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

async function shot(name) {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
}
function step(name) { console.log(`✓ ${name}`); }

try {
  // 1. Registrierung
  await page.goto(`${BASE}/registrieren`, { waitUntil: "load" });
  await page.getByLabel("Ihr Name").fill("Erika Testmeisterin");
  await page.getByLabel("E-Mail-Adresse").fill(email);
  await page.getByLabel("Passwort").fill(password);
  await page.locator("#acceptTerms").click();
  await page.getByRole("button", { name: "Konto erstellen" }).click();
  await page.waitForURL("**/onboarding");
  step("Registrierung → Onboarding");

  // 2. Onboarding
  await page.getByLabel("Betriebsname").fill("Testmeister Haustechnik GmbH");
  await page.getByLabel("Telefonnummer").fill("+49 30 1234567");
  await shot("01-onboarding");
  await page.getByRole("button", { name: "Betrieb anlegen und starten" }).click();
  await page.waitForURL("**/dashboard?willkommen=1");
  await page.getByText("Erste Schritte").waitFor();
  step("Workspace angelegt, leeres Dashboard");
  await shot("02-dashboard-leer");

  // 3. Lead anlegen
  await page.goto(`${BASE}/leads/neu`, { waitUntil: "load" });
  await page.getByRole("textbox", { name: /^Name/ }).fill("Klaus Kundenmann");
  await page.getByRole("textbox", { name: "Telefon", exact: true }).fill("+49 30 9876543");
  await page.getByRole("textbox", { name: "Ort", exact: true }).fill("Berlin");
  await page.getByLabel("Beschreibung des Problems").fill("Heizung im Altbau macht laute Geräusche.");
  await page.getByRole("button", { name: "Lead anlegen" }).click();
  await page.waitForURL(/\/leads\/[0-9a-f-]{36}/);
  await page.getByRole("heading", { name: "Klaus Kundenmann" }).waitFor();
  await page.getByText("Lead angelegt (Quelle: manuell)").waitFor();
  step("Lead angelegt inkl. Aktivität");

  // 4. Notiz
  await page.getByPlaceholder("Notiz hinzufügen …").fill("Kunde bevorzugt Termine vormittags.");
  await page.getByRole("button", { name: "Notiz speichern" }).click();
  await page.getByText("Kunde bevorzugt Termine vormittags.").waitFor();
  step("Notiz gespeichert");
  await shot("03-lead-detail");

  // 5. Anruf erfassen + KI-Auswertung (regelbasiert)
  await page.goto(`${BASE}/anrufe/neu`, { waitUntil: "load" });
  await page.getByLabel("Anrufer").fill("Petra Probe");
  await page.getByLabel("Telefonnummer").fill("+49 30 5550101");
  await page.getByLabel("Gesprächszusammenfassung").fill(
    "Mein Name ist Petra Probe. Rohrbruch im Keller, Wasser läuft aus! Adresse: Lindenstraße 12, 10115 Berlin. Bitte sofort zurückrufen unter 030 5550101.",
  );
  await page.getByRole("button", { name: "Anruf speichern" }).click();
  await page.waitForURL(/\/anrufe\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Angaben extrahieren" }).click();
  await page.getByText("Menschliche Prüfung erforderlich").waitFor();
  await page.getByText("Lindenstraße 12, 10115 Berlin", { exact: true }).waitFor();
  step("Anruf erfasst, Extraktion erkennt Notfall + Adresse");
  await shot("04-anruf-extraktion");
  await page.getByRole("button", { name: "Lead aus Auswertung anlegen" }).click();
  await page.waitForURL(/\/leads\/[0-9a-f-]{36}/);
  await page.getByRole("heading", { name: "Petra Probe" }).waitFor();
  await page.getByText("Menschliche Prüfung erforderlich").waitFor();
  step("Lead aus Extraktion (Notfall, Prüfpflicht)");

  // 6. Rückruf planen
  await page.getByRole("link", { name: "Rückruf planen" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Speichern" }).click();
  await page.getByText("Rückruf geplant.").waitFor();
  step("Rückruf geplant");

  // 7. Termin vorschlagen – „bestätigt“ ohne Kundenbestätigung muss scheitern
  await page.goto(`${BASE}/termine?neu=1`, { waitUntil: "load" });
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: /^Titel/ }).fill("Besichtigung Heizung");
  await dialog.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "Bestätigt" }).click();
  await dialog.getByRole("button", { name: "Speichern" }).click();
  await page.getByText("ausdrücklich bestätigt hat").first().waitFor();
  step("Termin ohne Kundenbestätigung wird abgelehnt");
  await dialog.locator("#a-confirmed").click();
  await dialog.getByRole("button", { name: "Speichern" }).click();
  await page.getByText("Termin angelegt.").waitFor();
  step("Termin mit Kundenbestätigung gespeichert");
  await shot("05-termine");

  // 8. Dashboard zeigt echte Zahlen
  await page.goto(`${BASE}/dashboard`);
  const leadsCard = page.getByRole("link", { name: /Neue Leads/ });
  await leadsCard.getByText("2", { exact: true }).waitFor();
  step("Dashboard: 2 neue Leads aus echten Daten");
  await shot("06-dashboard");

  // 9. Kanban + Demo-Daten
  await page.goto(`${BASE}/leads?ansicht=kanban`);
  await page.getByRole("region", { name: "Neu" }).getByText("Klaus Kundenmann").waitFor();
  step("Kanban-Ansicht");
  await shot("07-kanban");

  // 10. Mobile Ansicht
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/dashboard`);
  await page.getByRole("button", { name: "Navigation öffnen" }).click();
  await page.getByRole("link", { name: "Anrufe" }).click();
  await page.waitForURL("**/anrufe");
  step("Mobile Navigation");
  await shot("08-mobile-anrufe");

  // 11. Logout + Zugriffsschutz
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.getByRole("button", { name: "Benutzermenü" }).click();
  await page.getByRole("menuitem", { name: "Abmelden" }).click();
  await page.waitForURL("**/login");
  await page.goto(`${BASE}/leads`);
  await page.waitForURL("**/login?next=%2Fleads");
  step("Logout + Zugriffsschutz");

  const relevant = errors.filter((e) => !e.includes("favicon"));
  if (relevant.length) {
    console.log("Browser-Fehler:", relevant);
    process.exitCode = 1;
  } else console.log("\nE2E-Smoke-Test erfolgreich.");
} catch (e) {
  console.error("✗ Fehler:", e.message);
  await shot("fehler");
  process.exitCode = 1;
} finally {
  await browser.close();
}
}

main();
