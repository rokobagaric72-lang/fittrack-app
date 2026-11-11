# MORBERRY Wallet 2.0 – Produktdokumentation

Stand: November 2026 · Betrifft den Ordner `morberry-loyalty/`

Morberry 2.0 macht aus dem visuellen Prototyp ein vollständiges Treueprogramm: eine Kundenkarte im Browser, eine Kassen-App für das Team, einen Admin-Bereich und eine echte Apple-Wallet-Anbindung. Das Design (Lila-Farbwelt, Bowl-Stempel, dunkle Wallet-Karte, Playfair/Geist) ist erhalten und verfeinert.

---

## 1. Bestandsaufnahme (Audit des Prototyps)

| | Befund |
| --- | --- |
| **Blieb** | Farbwelt und Typografie, dunkle Karte, Bowl-Stempel, React/TypeScript/Tailwind, Node-Backend ohne Framework, gehashte Kartentokens, Tests mit `node:test`. |
| **Verbessert** | Mitarbeiterzugang war ein einziger geteilter Schlüssel → eigene Konten mit Rollen. Einlösung setzte nur auf 0 → Belohnungen mit Historie und Runden. Einstellungen nur per Datei → Admin-Bereich. Updates erst nach bis zu 15 s → Live-Updates. Texte teils 10 px → mindestens 11–12 px. Zu viel Glow → reduziert, Gold nur für Belohnungen. |
| **Entfernt** | Geteilter `X-Staff-Key`, automatische Kartenerstellung für jeden Besucher, Vorschau-Karte im Live-Betrieb. |
| **Fehlte** | QR-Code, Scanner, Kassenablauf, Admin, Wallet-Pass/Web-Service/Push, Doppel-Scan-Schutz, Storno, Datenexport/-löschung, Audit-Log, Tests für Einlösung und neue Runde. |

Bestehende Daten werden beim ersten Start automatisch auf das neue Format migriert (Stempel und Verlauf bleiben erhalten, die alte Datei wird als Backup daneben gelegt).

---

## 2. Was wurde verbessert / neu entwickelt?

### Kundenkarte (`/`)
- **Registrierung** per Tipp („Meine Karte erstellen“), ohne Name, E-Mail oder Telefonnummer.
- **Stempelkarte** mit 10 Feldern, eigenem Belohnungsfeld (Champagner-Rand, Geschenk-Symbol), Fortschritt, Runde und Mitgliedsnummer.
- **QR-Code** auf der Karte: signiert, 2 Minuten gültig, nur einmal verwendbar, erneuert sich automatisch. Er enthält **keine** Stempelanzahl.
- **Live-Updates** (Server-Sent Events): Der Stempel erscheint auf dem Handy des Gastes in < 0,5 s nach dem Tippen an der Kasse. Fallback: Abfrage alle 20 s.
- **Stempel-Animation** nur bei vom Server bestätigten Änderungen: Karte reagiert, neuer Stempel springt ein und leuchtet kurz, Balken und Zähler laufen mit, Banner „Yay! Dein neuer Stempel ist da.“ / „2 von 10 – nur noch 8 Bowls bis zu deiner Gratis-Bowl!“. Haptik auf unterstützten Geräten (Android). `prefers-reduced-motion` schaltet Animationen ab.
- **Belohnung 2.0:** bei 10/10 goldener Rand, alle Stempel leuchten, kurze Konfetti-Celebration, „YOU DID IT!“ – „Deine nächste Bowl geht auf uns.“ – „Bereit zum Einlösen“. Nach der Einlösung: „Deine Belohnung wurde erfolgreich eingelöst“, neue Runde.
- **Offline:** zeigt den zuletzt bestätigten Stand (gekennzeichnet), nie erfundene Daten.
- **Datenschutz-Dialog** mit „Meine Daten herunterladen“ und „Karte und Daten löschen“.
- **Ohne Apple Wallet** (Android, Desktop): Die Web-Karte ist vollwertig; Chrome bietet „Karte als App speichern“ an.

### Kasse (`/staff`)
- Eigener Login pro Person, Sitzung 12 h.
- **Scanner** über die Handykamera (native Erkennung in Chrome, Fallback-Decoder für Safari/iOS) oder Eingabe der Mitgliedsnummer.
- Nach dem Scan: Karte, Stand, Runde, letzter Stempel, Verlauf. **Ein Tipp** vergibt den Stempel; mehrere Bowls über +/−.
- **Doppel-Scan-Schutz:** Innerhalb von 60 s (einstellbar) wird ein zweiter Stempel nur nach Rückfrage vergeben.
- **Belohnung einlösen** mit Bestätigung; serverseitig genau einmal.
- **Storno** eigener Stempel innerhalb von 10 Minuten (einstellbar); danach nur durch Admins.
- Liste der eigenen letzten Buchungen.

### Verwaltung (`/admin`)
- **Übersicht:** registrierte, aktive (30 Tage) und wiederkehrende Kunden, vergebene Stempel, eingelöste und offene Belohnungen, Stempel heute.
- **Kunden:** Suche, Profil, komplette Stempel- und Belohnungshistorie, Wallet-Status, Export (JSON), QR-Code sperren, Löschen (mit Eingabe der Nummer).
- **Kampagne:** Stempel bis zur Belohnung, Willkommensstempel, Belohnung (Titel, Text, Foto), Stempel pro Besuch, Doppel-Scan-Schutz, Storno-Fenster, **Aktionen** mit Zeitraum (z. B. doppelte Stempel). Alles ohne Codeänderung.
- **Team:** Zugänge anlegen (Passwort wird erzeugt und einmal angezeigt), Rolle ändern, sperren, Passwort zurücksetzen.
- **Protokoll:** Anmeldungen (auch fehlgeschlagene), Einlösungen, Stornos, Einstellungs- und Teamänderungen, Exporte, Löschungen; dazu alle Buchungen.

### Apple Wallet (Server)
- Erstellt pro Mitglied einen **signierten Store-Card-Pass** (`.pkpass`: `pass.json`, Bilder, `manifest.json`, PKCS#7-Signatur mit WWDR-Zwischenzertifikat).
- Pass zeigt Stempel, Belohnungsstatus, Mitgliedsnummer, Runde und einen Stempelstreifen; QR-Code mit signierter Mitgliedskennung.
- **PassKit Web Service** (`/wallet/v1/…`): Geräteregistrierung, geänderte Pässe, aktueller Pass mit `If-Modified-Since`, Log.
- **APNs-Push** nach jeder bestätigten Änderung → das iPhone lädt den neuen Pass und zeigt **genau eine** Mitteilung (z. B. „Nur noch 2 Bowls bis zu deiner Belohnung!“).
- Download über einen 2-Minuten-Einmallink (das Kartentoken landet nie in einer URL).
- Der Button ist nur aktiv, wenn echte Zertifikate geladen sind. Keine Simulation.

---

## 3. Was ist produktionsfähig?

| Bereich | Status |
| --- | --- |
| Kundenkarte, Registrierung, QR-Code, Live-Updates | **Produktionsfähig** |
| Kasse: Scan, Stempel, Mehrfach-Stempel, Doppel-Scan-Schutz, Einlösung, Storno | **Produktionsfähig** |
| Admin: Übersicht, Kunden, Kampagne/Aktionen, Team, Protokoll | **Produktionsfähig** |
| Sicherheit: Rollen, Sitzungen, CSRF-Schutz, Rate Limits, Idempotenz, Replay-Schutz, Audit-Log | **Produktionsfähig** |
| DSGVO: Datenminimierung, Export, Löschung (Kunde und Admin) | **Produktionsfähig** (Datenschutztext rechtlich prüfen lassen) |
| Apple Wallet: Pass-Signatur, Web Service, Push | **Fertig implementiert und mit Test-Zertifikaten geprüft.** Live erst mit den echten Apple-Zertifikaten; danach einmal auf einem echten iPhone testen. |
| Mehrere Filialen / andere Restaurants (Mandanten) | **Noch nicht** – siehe Abschnitt 7 |

---

## 4. Welche Apple-Zertifikate werden benötigt?

Alles im **Apple-Developer-Konto von Morberry** (Apple Developer Program, 99 USD/Jahr, auf die Firma):

1. **Team ID** – 10 Zeichen, unter *Membership*. → `WALLET_TEAM_ID`
2. **Pass Type ID** – unter *Certificates, Identifiers & Profiles → Identifiers → Pass Type IDs*, z. B. `pass.de.morberry.loyalty`. → `WALLET_PASS_TYPE_ID`
3. **Pass Type ID Certificate** – zur Pass Type ID ein Zertifikat erstellen (CSR in der Schlüsselbundverwaltung), herunterladen, im Schlüsselbund als `.p12` exportieren und umwandeln:
   ```bash
   openssl pkcs12 -legacy -in pass.p12 -clcerts -nokeys -out pass-cert.pem
   openssl pkcs12 -legacy -in pass.p12 -nocerts -out pass-key.pem      # mit Passphrase
   ```
   → `WALLET_CERT_PATH`, `WALLET_KEY_PATH`, `WALLET_KEY_PASSPHRASE`. Läuft nach 1 Jahr ab (der Server meldet das beim Start).
4. **Apple WWDR Intermediate Certificate (G4)** – von apple.com/certificateauthority:
   ```bash
   openssl x509 -inform DER -in AppleWWDRCAG4.cer -out wwdr.pem
   ```
   → `WALLET_WWDR_PATH`
5. **Push (APNs):** kein eigenes Zertifikat nötig – Wallet-Pushes nutzen das Pass-Type-ID-Zertifikat. Der Server braucht ausgehend HTTPS/HTTP-2 zu `api.push.apple.com:443`.
6. **„Add to Apple Wallet“-Badge:** Vor dem Start den selbst gestalteten Button durch Apples offizielles Badge ersetzen (Vorgabe der Apple-Richtlinien; `src/components/WalletButton.tsx`).

Zertifikate und Schlüssel gehören **nur auf den Server** (z. B. `/etc/morberry/`, Rechte `600`), nie ins Repository oder Frontend.

---

## 5. Welche Backend-Konfiguration fehlt noch?

Alle Werte stehen mit Erklärung in `.env.example`.

| Variable | Wofür | Status |
| --- | --- | --- |
| `APP_SECRET` | signiert QR-Codes, Wallet-Tokens, Download-Links | **fehlt** – 32+ Zufallszeichen erzeugen |
| `PUBLIC_BASE_URL` | öffentliche HTTPS-Adresse | **fehlt** – Domain festlegen, z. B. `karte.morberry.de` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | erster Admin beim ersten Start | **fehlt** |
| `WALLET_*` (5 Werte) | Apple Wallet | **fehlt** – siehe Abschnitt 4 |
| `DATA_FILE` | Speicherort der Daten | Standard vorhanden, für Server festlegen |
| `TRUST_PROXY=true` | hinter Reverse-Proxy | beim Deployment setzen |
| `STORE_LATITUDE/LONGITUDE` | Pass erscheint auf dem Sperrbildschirm in Store-Nähe | optional, Koordinaten vor Ort messen |

Der Server prüft die Konfiguration beim Start und bricht mit einer klaren Meldung ab, wenn etwas fehlt oder unvollständig ist (z. B. nur ein Teil der Wallet-Werte).

---

## 6. Live schalten

1. **Server:** kleine Linux-VM mit Node.js ≥ 20 (z. B. Hetzner, Standort Deutschland), verschlüsselte Festplatte.
2. **Code und Build:**
   ```bash
   cd morberry-loyalty
   npm ci
   npm run build          # erzeugt dist/
   npm test               # Backend-Tests
   ```
3. **Konfiguration:** Werte aus `.env.example` als Umgebungsvariablen setzen (z. B. systemd `EnvironmentFile`).
4. **Starten:** `npm start` als systemd-Dienst (Neustart bei Absturz). Ein Prozess liefert App und API aus.
5. **HTTPS:** Reverse-Proxy davor, z. B. Caddy mit automatischem Let's-Encrypt-Zertifikat:
   ```
   karte.morberry.de {
     reverse_proxy localhost:8787 {
       flush_interval -1        # für Live-Updates
     }
   }
   ```
6. **Erster Login:** `https://karte.morberry.de/admin` mit dem Bootstrap-Admin → Team-Zugänge anlegen → `ADMIN_PASSWORD` aus der Konfiguration entfernen.
7. **Kampagne prüfen:** Belohnung, Stempelanzahl, Willkommensstempel (Standard: 0).
8. **Wallet aktivieren:** Zertifikate hinterlegen, `WALLET_*` setzen, neu starten, einmal mit einem echten iPhone Pass hinzufügen → stempeln → Mitteilung prüfen.
9. **Backups:** `DATA_FILE` täglich sichern (verschlüsselt, mit Aufbewahrungsfrist).
10. **Im Store:** QR-Aufsteller mit `https://karte.morberry.de`, Kassen-Handy mit `/staff` als Lesezeichen auf dem Home-Bildschirm.
11. **Rechtliches:** Datenschutzerklärung von Morberry um das Treueprogramm ergänzen (Text im Kunden-Dialog prüfen lassen), Teilnahmebedingungen (z. B. Verfall, Barauszahlung ausgeschlossen).

Wallet-Assets (Stempelstreifen) nach einer Änderung von „Stempel bis zur Belohnung“ neu erzeugen: `npm run wallet:assets -- <anzahl>`. Ohne passende Bilder bleibt der Pass gültig, nur ohne Streifen.

---

## 7. Sicherheit und Datenschutz im Detail

- **Kunden:** zufälliges 256-bit-Token im Browser; auf dem Server nur als SHA-256-Hash. Das Token erlaubt nur Lesen, QR-Code, Export und Löschen der eigenen Karte.
- **Personal:** scrypt-Passwörter, HttpOnly-/SameSite-Strict-Cookie (Secure in Produktion), Sitzungen 12 h (Team) bzw. 8 h (Admin), Sperren beendet Sitzungen sofort, der letzte Admin kann sich nicht aussperren.
- **CSRF:** Pflicht-Header `X-Requested-With` + Origin-Prüfung für alle Änderungen.
- **Rate Limits:** Login (5 Fehlversuche je Name / 10 je IP pro 15 min), Registrierung, Kunden- und Team-Anfragen, Wallet-Service.
- **QR-Codes:** HMAC-signiert, ohne Stempelanzahl; Web-Code 120 s gültig und nur einmal stempelbar (Replay-Schutz); Wallet-Code statisch (Apple kann Barcodes nicht rotieren), sperrbar.
- **Doppelte Vorgänge:** Idempotenz-Schlüssel pro Kassenaktion (Doppeltipp/Netzwerk-Retry wird nur einmal gebucht), Doppel-Scan-Fenster mit Rückfrage.
- **Audit:** Jede Buchung trägt Person, Zeit und Methode (QR, Wallet, Nummer); Verwaltungsaktionen im Protokoll.
- **Daten:** keine personenbezogenen Stammdaten; Export/Löschung durch Kunde und Admin; Datei mit Rechten `600`, atomare Schreibvorgänge; beschädigte Datei → Server startet nicht, statt Daten zu überschreiben.
- **HTTP:** strikte Content-Security-Policy, keine externen Skripte oder Schriften, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.

---

## 8. Tests

```bash
npm test                         # 19 Backend-Tests (inkl. echter Pass-Signaturprüfung mit OpenSSL)
npm run build                    # TypeScript + Produktions-Build
# End-to-End im Browser (Server mit DEMO_MODE=true und Bootstrap-Admin starten):
BASE_URL=http://localhost:8787 ADMIN_USER=admin ADMIN_PASS=… npm run e2e
```

Abgedeckt: Registrierung, Mitgliedskarte, Stempelvergabe, doppelte Stempel (Idempotenz, Doppel-Scan), Fortschrittsberechnung und Texte, Freischaltung, Einlösung (nur einmal), neue Runde, Zustandsfolge 0 → 1 → 9 → 10 → eingelöst → neue Runde, QR-Validierung (gültig, manipuliert, abgelaufen, wiederverwendet, falsche Karte, gesperrt), Wallet (Pass-Aufbau, Manifest, Signatur, Registrierung, geänderte Pässe, `304`, Push nur nach bestätigter Änderung), Mitarbeiterrechte (Rollen, CSRF, gesperrte Konten, letzter Admin, Rate Limit), Storno, Einstellungen/Aktionen, DSGVO, Live-Updates, Migration, beschädigte Daten.

Der E2E-Test simuliert die Handykamera mit dem echten QR-Code der Kundenkarte und prüft den kompletten Ablauf im Browser.

---

## 9. Grenzen und nächste Schritte

- **Speicher:** eine JSON-Datei, ein Prozess – passend für einen Store mit tausenden Kunden. Für mehrere Filialen oder andere Restaurants: Wechsel auf PostgreSQL (nur `server/lib/store.mjs` ist betroffen) und Mandanten-Kennung pro Betrieb.
- **Google Wallet:** nicht umgesetzt; Android-Kunden nutzen die Web-Karte (installierbar).
- **Admin-Sicherheit:** Zwei-Faktor-Anmeldung für Admins empfohlen, bevor das System an weitere Betriebe geht.
- **Passwort vergessen:** Zurücksetzen durch einen Admin (bewusst ohne E-Mail, da keine E-Mail-Adressen gespeichert werden).
- **Echte Geräte:** Getestet in Chromium (iPhone-, Pixel-, iPad- und Desktop-Größen). Vor dem Start einmal auf echtem iPhone-Safari und Android-Chrome durchklicken.
