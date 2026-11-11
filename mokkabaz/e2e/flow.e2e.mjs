/**
 * End-to-End-Test der wichtigsten Abläufe gegen eine laufende Instanz
 * (Next.js + Supabase mit eingespieltem seed.sql, E-Mail-Bestätigung AUS).
 *
 *   BASE_URL=http://localhost:3000 node e2e/flow.e2e.mjs
 *
 * Optional: SHOTS=./e2e/screenshots für Screenshots.
 * Der Mitarbeiter-Scanner wird mit einer echten (virtuellen) Kamera getestet:
 * Der QR-Code des Kunden wird als Video-Datei in Chromium eingespeist (benötigt ffmpeg).
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import QRCode from "qrcode";

// Playwright wird bewusst nicht als Projekt-Abhängigkeit installiert (Browser-Download);
// global oder per `npm i -D playwright` bereitstellen.
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS;
const PW = "Mokkabaz2026!";
const iphone = devices["iPhone 13"];
let step = 0;

function ok(cond, msg) {
  if (!cond) throw new Error("✗ " + msg);
  console.log(`  ✓ ${msg}`);
}
async function shot(page, name) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${String(++step).padStart(2, "0")}-${name}.png`), fullPage: false });
}
async function login(page, url, email, password = PW) {
  await page.goto(BASE + url);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("login") && !u.pathname.endsWith("anmelden")), page.click("button[type=submit]")]);
}
const api = (page, url, body, method = "POST") =>
  page.evaluate(
    async ([url, body, method]) => {
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, body: await r.json().catch(() => null) };
    },
    [url, body, method],
  );

const browser = await chromium.launch();
try {
  // ------------------------------------------------------------ Landing
  console.log("Landingpage");
  const visitor = await browser.newContext({ ...iphone, locale: "de-DE" });
  const vp = await visitor.newPage();
  await vp.goto(BASE + "/");
  ok((await vp.textContent("h1"))?.includes("Jeder Besuch"), "Landingpage zeigt Hero");
  await shot(vp, "landing");

  // Geschützte Seiten leiten um
  await vp.goto(BASE + "/admin");
  ok(vp.url().includes("/admin/login"), "/admin ohne Login → Admin-Login");
  await vp.goto(BASE + "/karte");
  ok(vp.url().includes("/anmelden"), "/karte ohne Login → Kunden-Login");

  // ------------------------------------------------------------ Registrierung mit Empfehlungscode
  console.log("Registrierung");
  const admin0 = await browser.newContext();
  const ap0 = await admin0.newPage();
  await login(ap0, "/admin/login", "admin@mokkabaz.test");
  const email = `e2e.${Date.now()}@example.com`;
  const customer = await browser.newContext({ ...iphone, locale: "de-DE" });
  const cp = await customer.newPage();
  // Empfehlungscode von Lena aus dem Admin holen
  await ap0.goto(BASE + "/admin/kunden?q=lena");
  await ap0.click("text=Lena Schmidt");
  const refCode = (await ap0.locator("dd.font-mono").textContent()).trim();
  ok(/^MKB[0-9A-F]{6}$/.test(refCode), `Empfehlungscode gelesen (${refCode})`);

  await cp.goto(`${BASE}/registrieren?ref=${refCode}`);
  await shot(cp, "registrierung");
  await cp.fill("#full_name", "Erika Mustermann");
  await cp.fill("#email", email);
  await cp.fill("#password", "SehrGeheim123");
  await cp.check("#privacy");
  await Promise.all([cp.waitForURL("**/karte**"), cp.click("button[type=submit]")]);
  ok(cp.url().includes("/karte"), "Registrierung → Stempelkarte");
  await cp.waitForSelector("text=Erika");
  ok(await cp.locator("text=/1\\/10/").count(), "Willkommensstempel 1/10 sichtbar");
  await shot(cp, "karte-neu");

  // QR-Sheet öffnen
  await cp.click("text=QR-Code zum Stempeln zeigen");
  await cp.waitForSelector("[role=dialog] svg path");
  ok(true, "QR-Code wird angezeigt");
  await shot(cp, "qr-code");
  await cp.click("[aria-label=Schließen]");

  // Token für die Tests direkt holen
  const qr1 = await api(cp, "/api/card/qr", null, "GET");
  ok(qr1.status === 200 && qr1.body.token.startsWith("MKB1."), "Kunde erhält signierten QR-Token");
  ok(!qr1.body.token.includes("@") && !qr1.body.token.includes("Erika"), "QR-Token enthält keine personenbezogenen Daten");

  // Kunde darf nicht stempeln
  const forbidden = await api(cp, "/api/staff/scan", { token: qr1.body.token });
  ok(forbidden.status === 403, "Kunde kann keine Karten scannen (403)");

  // ------------------------------------------------------------ Mitarbeiter: echter Kamera-Scan
  console.log("Mitarbeiter-Scanner (virtuelle Kamera)");
  const dir = mkdtempSync(path.join(tmpdir(), "mkb-"));
  const png = path.join(dir, "qr.png");
  const y4m = path.join(dir, "qr.y4m");
  await QRCode.toFile(png, qr1.body.token, { width: 480, margin: 4 });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-loop", "1", "-i", png, "-vf", "pad=640:480:(ow-iw)/2:(oh-ih)/2:white,format=yuv420p", "-t", "3", "-r", "10", y4m]);
  const camBrowser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${y4m}`],
  });
  const staffCtx = await camBrowser.newContext({ ...iphone, locale: "de-DE", permissions: ["camera"] });
  const sp = await staffCtx.newPage();
  await login(sp, "/mitarbeiter/login", "barista@mokkabaz.test");
  ok(sp.url().endsWith("/mitarbeiter"), "Mitarbeiter-Login → Scanner");
  await sp.waitForSelector("text=Erika Mustermann", { timeout: 20000 });
  ok(true, "QR-Code per Kamera erkannt, Kundenkonto geöffnet");
  await shot(sp, "scanner-kunde");
  // Doppelklick: Idempotenz
  await sp.locator("button:has-text('Stempeln')").dblclick();
  await sp.waitForSelector("text=/\\+1 Stempel für Erika/");
  ok(true, "Stempel vergeben");
  await shot(sp, "scanner-gestempelt");

  // Kundenkarte aktualisiert sich live (+1 Stempel + 2 Empfehlungsbonus = 4)
  await cp.waitForSelector("text=/4\\/10/", { timeout: 15000 });
  ok(true, "Kundenkarte zeigt neuen Stand live (1 + 1 + 2 Empfehlungsbonus = 4)");
  await shot(cp, "karte-nach-stempel");

  // Replay: derselbe Token durch anderen Mitarbeiter
  const staff2 = await browser.newContext();
  const sp2 = await staff2.newPage();
  await login(sp2, "/mitarbeiter/login", "service@mokkabaz.test");
  const replay = await api(sp2, "/api/staff/scan", { token: qr1.body.token });
  ok(replay.status === 422 && replay.body.error === "token_used", "Replay des QR-Codes wird abgelehnt");

  // Manipulierter Token
  const parts = qr1.body.token.split(".");
  parts[2] = String(Number(parts[2]) + 999);
  const tampered = await api(sp2, "/api/staff/scan", { token: parts.join(".") });
  ok(tampered.body.error === "bad_signature", "Manipulierter QR-Code wird abgelehnt");

  // Gleicher Mitarbeiter scannt denselben Code erneut → gleiche Sitzung, kein zweiter Stempel
  const again = await api(sp, "/api/staff/scan", { token: qr1.body.token });
  ok(again.body.session?.stamped === true, "Erneutes Scannen: Sitzung bereits gestempelt");
  const dbl = await api(sp, "/api/staff/stamp", { sessionId: again.body.session.id, count: 1, idempotencyKey: crypto.randomUUID() });
  ok(dbl.body.error === "already_stamped", "Doppelte Stempelvergabe verhindert");

  // Sperrzeit: neuer QR-Code direkt danach
  const qr2 = await api(cp, "/api/card/qr", null, "GET");
  const s2 = await api(sp2, "/api/staff/scan", { token: qr2.body.token });
  ok(s2.body.card.cooldown_seconds > 0, "Sperrzeit wird angezeigt");
  const cd = await api(sp2, "/api/staff/stamp", { sessionId: s2.body.session.id, count: 1, idempotencyKey: crypto.randomUUID() });
  ok(cd.body.error === "cooldown", "Stempel innerhalb der Sperrzeit abgelehnt");

  // ------------------------------------------------------------ Admin: Stempel korrigieren → Prämie
  console.log("Admin");
  const ap = ap0;
  await ap.goto(BASE + `/admin/kunden?q=${encodeURIComponent(email)}`);
  await ap.click("text=Erika Mustermann");
  await ap.fill("input[name=delta]", "6");
  await ap.fill("input[name=reason]", "E2E-Test Gutschrift");
  await ap.click("button:has-text('Buchen')");
  await ap.waitForSelector("text=6 Stempel gutgeschrieben.");
  ok(true, "Admin bucht 6 Stempel manuell");
  await ap.reload();
  ok(await ap.locator("text=Heißgetränk nach Wahl gratis").count(), "Karte voll → Prämie automatisch freigeschaltet");
  await shot(ap, "admin-kunde");

  // Kunde sieht Prämie + Feier
  await cp.waitForSelector("text=Prämie freigeschaltet", { timeout: 15000 });
  ok(true, "Kunde wird über neue Prämie benachrichtigt");
  await shot(cp, "praemie-feier");
  await cp.click("text=Wunderbar!");

  // Einlösen über Scan-Sitzung – genau einmal
  const qr3 = await api(cp, "/api/card/qr", null, "GET");
  const s3 = await api(sp2, "/api/staff/scan", { token: qr3.body.token });
  ok(s3.body.rewards.length === 1, "Mitarbeiter sieht offene Prämie");
  const r1 = await api(sp2, "/api/staff/redeem", { sessionId: s3.body.session.id, rewardId: s3.body.rewards[0].id });
  const r2 = await api(sp2, "/api/staff/redeem", { sessionId: s3.body.session.id, rewardId: s3.body.rewards[0].id });
  ok(r1.status === 200 && r2.body.error === "already_redeemed", "Prämie eingelöst, zweite Einlösung abgelehnt");

  // Sperren
  await ap.reload();
  await ap.fill("input[name=reason]", "E2E Sperrtest");
  ap.once("dialog", (d) => d.accept());
  await ap.click("button:has-text('Konto sperren')");
  await ap.waitForSelector("text=Konto gesperrt.");
  const qr4 = await api(cp, "/api/card/qr", null, "GET");
  const s4 = await api(sp2, "/api/staff/scan", { token: qr4.body.token });
  ok(s4.body.customer.blocked === true, "Gesperrter Kunde wird beim Scan markiert");
  await ap.click("button:has-text('Entsperren')"); // ohne Rückfrage
  await ap.waitForSelector("text=Konto entsperrt.");

  // Alle Admin-Seiten laden
  for (const [p, text] of [
    ["/admin", "Registrierte Kunden"],
    ["/admin/kunden", "Treffer"],
    ["/admin/belohnungen", "Aktuelle Stempelkarte"],
    ["/admin/aktionen", "Neue Aktion"],
    ["/admin/statistiken", "Besuche nach Wochentag"],
    ["/admin/mitarbeiter", "Teamzugang anlegen"],
    ["/admin/einstellungen", "Empfehlungsprogramm"],
    ["/admin/protokoll", "Replay abgewehrt"],
  ]) {
    await ap.goto(BASE + p);
    await ap.waitForSelector(`text=${text}`);
    ok(true, `${p} lädt`);
    if (["/admin", "/admin/statistiken", "/admin/belohnungen", "/admin/protokoll"].includes(p)) await shot(ap, "admin" + p.replaceAll("/", "-"));
  }

  // Belohnung ändern: 8 Stempel
  await ap.goto(BASE + "/admin/belohnungen");
  const first = ap.locator('form:has(input[name=title][value="Heißgetränk nach Wahl gratis"])');
  await first.locator("input[name=stamps_required]").fill("8");
  await first.locator("button:has-text('Speichern')").click();
  await ap.waitForSelector("text=8 Stempel = Heißgetränk");
  ok(true, "Stempelanzahl der Kartenprämie geändert (10 → 8)");
  await cp.goto(BASE + "/karte");
  ok(await cp.locator("text=/\\/8/").count(), "Kundenkarte nutzt neue Stempelanzahl");
  await first.locator("input[name=stamps_required]").fill("10");
  await first.locator("button:has-text('Speichern')").click();
  await ap.waitForSelector("text=10 Stempel = Heißgetränk");

  // Mitarbeiter anlegen
  await ap.goto(BASE + "/admin/mitarbeiter");
  const staffMail = `team.${Date.now()}@mokkabaz.test`;
  await ap.fill("#sn", "Neue Kollegin");
  await ap.fill("#se", staffMail);
  await ap.fill("#sp", "TeamPasswort123");
  await ap.click("button:has-text('Zugang anlegen')");
  await ap.waitForSelector("text=Zugang für Neue Kollegin angelegt.");
  const newStaff = await browser.newContext();
  const ns = await newStaff.newPage();
  await login(ns, "/mitarbeiter/login", staffMail, "TeamPasswort123");
  ok(ns.url().endsWith("/mitarbeiter"), "Neuer Mitarbeiter kann sich anmelden");
  // Kunde kommt nicht in den Mitarbeiterbereich
  await cp.goto(BASE + "/mitarbeiter");
  ok(cp.url().includes("/mitarbeiter/login"), "Kunde wird aus Mitarbeiterbereich ausgesperrt");

  // ------------------------------------------------------------ Apple Wallet (nur wenn konfiguriert)
  const passResp = await cp.evaluate(async () => {
    const r = await fetch("/api/wallet/apple");
    const buf = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, type: r.headers.get("content-type"), bytes: Array.from(buf) };
  });
  if (passResp.status === 503) {
    console.log("Apple Wallet: nicht konfiguriert – übersprungen");
  } else {
    console.log("Apple Wallet");
    ok(passResp.status === 200 && passResp.type === "application/vnd.apple.pkpass", "Kunde lädt .pkpass herunter");
    const { writeFileSync, readFileSync } = await import("node:fs");
    const pkpass = path.join(dir, "karte.pkpass");
    writeFileSync(pkpass, Buffer.from(passResp.bytes));
    const out = path.join(dir, "pass");
    execFileSync("unzip", ["-q", "-o", pkpass, "-d", out]);
    const pass = JSON.parse(readFileSync(path.join(out, "pass.json"), "utf8"));
    const manifest = JSON.parse(readFileSync(path.join(out, "manifest.json"), "utf8"));
    ok(Boolean(readFileSync(path.join(out, "signature")).length) && manifest["strip@2x.png"] && manifest["icon.png"], "Pass ist signiert und enthält Manifest, Icon und Stempel-Grafik");
    ok(pass.storeCard.headerFields[0].value.endsWith("/10") && pass.barcodes[0].message.startsWith("MKBW1."), `Pass zeigt Stempelstand (${pass.storeCard.headerFields[0].value}) und Wallet-Barcode`);
    ok(!pass.barcodes[0].message.includes("@"), "Wallet-Barcode ohne personenbezogene Daten");

    // Apple Web-Service: Gerät registrieren, Änderungen abfragen, Pass laden
    const auth = { Authorization: `ApplePass ${pass.authenticationToken}`, "Content-Type": "application/json" };
    const base = `${BASE}/api/wallet/apple/v1`;
    const reg = await fetch(`${base}/devices/e2edevice/registrations/${pass.passTypeIdentifier}/${pass.serialNumber}`, { method: "POST", headers: auth, body: JSON.stringify({ pushToken: "ab".repeat(32) }) });
    ok(reg.status === 201, "Gerät registriert sich für Updates (201)");
    const bad = await fetch(`${base}/devices/e2edevice/registrations/${pass.passTypeIdentifier}/${pass.serialNumber}`, { method: "POST", headers: { ...auth, Authorization: "ApplePass falsch" }, body: JSON.stringify({ pushToken: "ab".repeat(32) }) });
    ok(bad.status === 401, "Falsches Pass-Token wird abgelehnt (401)");
    const list = await fetch(`${base}/devices/e2edevice/registrations/${pass.passTypeIdentifier}?passesUpdatedSince=0`);
    const listJson = await list.json();
    ok(listJson.serialNumbers.includes(pass.serialNumber), "Geänderte Pässe werden gemeldet");
    const latest = await fetch(`${base}/passes/${pass.passTypeIdentifier}/${pass.serialNumber}`, { headers: auth });
    ok(latest.status === 200 && latest.headers.get("content-type") === "application/vnd.apple.pkpass", "Aktueller Pass wird ausgeliefert");

    // Mitarbeiter scannt Wallet-Barcode
    const ws = await api(sp2, "/api/staff/scan", { token: pass.barcodes[0].message });
    ok(ws.status === 200 && ws.body.customer.name === "Erika Mustermann", "Wallet-Barcode öffnet die Kundenkarte");
    const forged = pass.barcodes[0].message.replace(/\.(\d+)\./, ".99.");
    ok((await api(sp2, "/api/staff/scan", { token: forged })).body.error === "bad_signature", "Manipulierter Wallet-Barcode abgelehnt");

    // Admin widerruft → alter Barcode ungültig
    await ap.goto(BASE + `/admin/kunden?q=${encodeURIComponent(email)}`);
    await ap.click("text=Erika Mustermann");
    ap.once("dialog", (d) => d.accept());
    await ap.click("button:has-text('Wallet-Pass widerrufen')");
    await ap.waitForSelector("text=Wallet-Pass widerrufen. Der alte Barcode");
    ok((await api(sp2, "/api/staff/scan", { token: pass.barcodes[0].message })).body.error === "revoked", "Widerrufener Wallet-Pass wird abgelehnt");
  }

  // ------------------------------------------------------------ Kundenprofil
  console.log("Profil & DSGVO");
  await cp.goto(BASE + "/profil");
  await cp.fill("#birthday", "1990-05-17");
  await cp.click("button:has-text('Speichern')");
  await cp.waitForSelector("text=Ihre Angaben wurden gespeichert.");
  ok(true, "Profil gespeichert");
  await shot(cp, "profil");
  const exp = await api(cp, "/api/me/export", null, "GET");
  ok(exp.status === 200 && exp.body.profile.email === email && exp.body.stamp_history.length >= 4, "Datenexport enthält Profil & Historie");
  // Konto löschen
  await cp.click("text=Konto löschen …");
  await cp.fill("#confirm", "LÖSCHEN");
  await Promise.all([cp.waitForURL("**/?geloescht=1"), cp.click("text=Endgültig löschen")]);
  ok(true, "Kunde hat Konto gelöscht (DSGVO Art. 17)");

  await camBrowser.close();
  console.log("\n✔ Alle E2E-Tests bestanden");
} finally {
  await browser.close();
}
