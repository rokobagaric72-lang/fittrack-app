# MORBERRY Wallet 2.0 – Digitales Treueprogramm

Kundenkarte, Kassen-App, Admin-Bereich und Apple-Wallet-Anbindung für Morberry Frankfurt.
Vollständige Produktdokumentation (Funktionen, Sicherheit, Apple-Zertifikate, Go-Live): **[docs/PRODUKT.md](docs/PRODUKT.md)**

| Route | Für wen | Inhalt |
| --- | --- | --- |
| `/` | Gäste | Stempelkarte mit QR-Code, Live-Stempel, Belohnung, Apple Wallet |
| `/staff` | Team | Login, Kamera-Scanner, Stempel vergeben, Belohnung einlösen, Storno |
| `/admin` | Admins | Übersicht, Kunden, Kampagne/Aktionen, Team, Protokoll |

| Karte | Belohnung | Kasse |
| --- | --- | --- |
| ![Karte](docs/iphone.png) | ![Belohnung](docs/iphone-reward.png) | ![Kasse](docs/staff.png) |

**Stack:** React 18 · TypeScript · Tailwind CSS · Lucide · Vite · Node.js (ohne Framework) · node-forge (Pass-Signatur)

## Schnellstart (Entwicklung)

```bash
cd morberry-loyalty
npm install

# Terminal 1 – Backend im Demo-Modus (neue Karten starten mit 1 / 10)
DEMO_MODE=true ADMIN_USERNAME=admin ADMIN_PASSWORD=bitte-aendern-123 npm run server

# Terminal 2 – Frontend mit Hot Reload
npm run dev        # http://localhost:5173  ·  /staff  ·  /admin
```

Produktion: `npm run build && npm start` (ein Prozess für App und API) – Konfiguration siehe `.env.example`.

## Befehle

| Befehl | |
| --- | --- |
| `npm test` | Backend-Tests (19, inkl. Wallet-Signaturprüfung) |
| `npm run build` | Typprüfung + Produktions-Build |
| `npm run e2e` | Browser-Ende-zu-Ende-Test (Server muss laufen, siehe docs) |
| `npm run user -- add <name> --role admin` | Zugang anlegen (Passwort wird einmal angezeigt) |
| `npm run wallet:assets -- 10` | Wallet-Bilder (Icon, Logo, Stempelstreifen) neu erzeugen |

## Struktur

```
server/            Node-Backend
  app.mjs          Routen, Rollen, CSRF, Rate Limits
  lib/loyalty.mjs  Stempel, Belohnungen, Runden, Storno, Statistik, DSGVO
  lib/wallet/      .pkpass-Erzeugung, PassKit Web Service, APNs
  test/            node:test-Suite
shared/messages.js Texte für Karte, Kasse und Wallet-Pass
src/customer/      Kundenkarte
src/staff/         Kasse inkl. Scanner
src/admin/         Verwaltung
e2e/flow.cjs       Browser-Test des kompletten Ablaufs
promo/             Konzeptvideo
```

## Promo-Video

`promo/morberry-wallet.mp4` (1080×1920, 31 s): Konzeptvideo – Karte ins Wallet, Scan an der Kasse, Live-Stempel, 10/10 „YOU DID IT!“, Einlösung und neue Runde. Neu rendern mit `node promo/render-video.cjs`.
