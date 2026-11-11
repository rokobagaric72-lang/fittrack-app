# Morberry – Digitale Stempelkarte

Eine digitale Stempelkarte für Morberry im Apple-Wallet-Stil, mobile-first für iPhone Safari gebaut. Die Oberfläche ist komplett auf Deutsch, und jeder gesammelte Stempel ist ein kleine Açaí-Bowl.

**Stack:** React 18 · TypeScript · Tailwind CSS · Lucide Icons · Vite, dazu ein kleines Node-Backend ohne Abhängigkeiten.

| iPhone | Desktop |
| --- | --- |
| ![iPhone](docs/iphone.png) | ![Desktop](docs/desktop.png) |

## Starten

```bash
cd morberry-loyalty
npm install

# Entwicklung (zwei Terminals)
STAFF_API_KEY=<mind. 16 zufällige Zeichen> npm run server   # Backend, http://localhost:8787
npm run dev                                                 # Frontend, http://localhost:5173 (leitet /api weiter)

# Betrieb (ein Prozess liefert App und API aus)
npm run build
STAFF_API_KEY=<mind. 16 zufällige Zeichen> npm start        # http://localhost:8787

# Tests des Backends
npm test
```

- Ist kein Backend erreichbar, zeigt die App einen **Vorschaumodus** mit 1/10 Stempeln und einem Hinweis im Footer.
- Fällt die Verbindung später aus, bleibt der **zuletzt bekannte Stand** der Karte sichtbar (Hinweis „Offline“), statt auf 1/10 zurückzufallen.
- Schriften liegen im Projekt und werden nicht von Google geladen; die App ruft keine fremden Server auf.

## Komponenten

`src/components/`: `Header`, `LoyaltyCard`, `StampGrid` (+ `Stamp`, `AcaiBowl`), `ProgressBar`, `RewardSection`, `WalletButton`, `HowItWorks`, `Footer`, `BrandLogo`.

- Standardwerte: `src/config/loyalty.ts` (`TOTAL_STAMPS = 10`, `INITIAL_STAMPS = 1`)
- Datenzugriff (nur lesend): `src/services/loyaltyService.ts`
- Live-Aktualisierung: Die Karte lädt alle 15 s neu und jedes Mal, wenn die Seite wieder sichtbar wird. Neue Bowl-Stempel springen animiert auf die Karte.

## Sicherheitsmodell

- Bei der Ausgabe einer Karte erhält der Kunde einen undurchsichtigen **Lese-Token**. Auf dem Server liegt nur dessen SHA-256-Hash. Der Token erlaubt nur das Lesen der eigenen Karte.
- Das Frontend kann **keine** Stempel hinzufügen.
- Stempel gibt es nur über die Mitarbeiter-API mit dem Header `X-Staff-Key` (zeitkonstanter Vergleich). Ist `STAFF_API_KEY` nicht gesetzt, ist die Mitarbeiter-API abgeschaltet.
- Den Willkommensstempel (1/10) setzt der Server bei der Ausgabe der Karte.
- Nach 10 falschen Mitarbeiter-Schlüsseln von einer Adresse sperrt der Server diese für 15 Minuten.
- Ist die Datendatei beschädigt, startet der Server nicht, statt sie mit einer leeren Datei zu überschreiben.
- Hinter einem Reverse-Proxy `TRUST_PROXY=true` setzen, damit die Begrenzungen die echte Besucher-Adresse nutzen.

| Methode | Pfad | Zugriff |
| --- | --- | --- |
| POST | `/api/loyalty/cards` | öffentlich (begrenzt) – gibt eine Karte aus, liefert `{cardId, token}` |
| GET | `/api/loyalty/card` | `Authorization: Bearer <token>` |
| GET | `/api/staff/cards/:cardId` | Mitarbeiter |
| POST | `/api/staff/cards/:cardId/stamps` | Mitarbeiter – +1 Stempel (409, wenn die Karte voll ist) |
| POST | `/api/staff/cards/:cardId/redeem` | Mitarbeiter – Belohnung einlösen, Stempel zurück auf 0 |

Beispiel (Mitarbeiter):
```bash
curl -X POST -H "X-Staff-Key: $STAFF_API_KEY" http://localhost:8787/api/staff/cards/12345678/stamps
```

Für den echten Betrieb: hinter HTTPS stellen, die JSON-Datei (`server/data/cards.json`) durch eine Datenbank ersetzen und eine Mitarbeiter-App oder Kassen-Anbindung mit eigenem Login bauen.

## Belohnung einstellen

`server/config.json`: `totalStamps`, `initialStamps`, `reward.title`, `reward.description`, `reward.imageUrl` (ein Produktfoto; ohne Foto wird die eingebaute Bowl-Grafik genutzt).

## Apple Wallet (vorbereitet)

Der Button „Zu Apple Wallet hinzufügen“ ist **nur aktiv**, wenn das Backend `walletPass.available: true` mit einer URL liefert. Das passiert nur, wenn diese Werte gesetzt sind:
`WALLET_PASS_ENABLED=true`, `WALLET_PASS_TYPE_ID`, `WALLET_TEAM_ID`, `WALLET_CERT_PATH` (eine vorhandene Datei).

Der Pass selbst muss noch gebaut werden: ein signiertes `.pkpass` (Pass-Type-ID-Zertifikat aus dem Apple-Developer-Konto, WWDR-Zertifikat, zum Beispiel mit `passkit-generator`) in der Route `/api/wallet/pass`, ausgeliefert mit `Content-Type: application/vnd.apple.pkpass`. Bis dahin antwortet die Route mit `501`, und der Button bleibt deaktiviert. Es gibt keine vorgetäuschte Wallet-Funktion. Für den Live-Betrieb verlangt Apple außerdem das offizielle „Add to Apple Wallet“-Badge statt eines selbst gestalteten Buttons.

## Branding

Farben (Lila `#6C3B9B`, Flieder, Gelb-Akzent), Schriften (Playfair Display, Geist) und der Ton der Texte orientieren sich an morberry.de. Der Schriftzug „Mor BERRY“ (`BrandLogo.tsx`) ist in Schrift nachgebaut und die Bowl (`AcaiBowl.tsx`) selbst gezeichnet; die Original-Logodatei und Produktfotos von Morberry sind nicht im Projekt. Für den echten Einsatz das offizielle Logo einsetzen: Jede Verwendung läuft über `BrandLogo`.

## Promo-Video (Apple-Wallet-Konzept)

`promo/morberry-wallet.mp4`: 1080×1920, 30 fps, 26,5 s, Hochformat (Reels/Stories/TikTok), komplett auf Deutsch. Ein Standbild daraus liegt als `promo/poster.png` bei.
Ablauf: Intro → Prämienseite → „Zu Apple Wallet hinzufügen“ → Fenster zum Hinzufügen → Pass landet im Wallet → Scan an der Kasse → Mitteilung über einen neuen Stempel → 10/10, Belohnung freigeschaltet → Outro.

- Live im Browser ansehen: `promo/wallet-promo.html` öffnen (läuft als Schleife)
- Neu rendern: `node promo/render-video.cjs` (braucht Playwright und ffmpeg; bildgenau, keine Bildschirmaufnahme)
- Standbilder: `node promo/render-video.cjs --stills 5,10,16 <ordner>`

Das Video ist eine Konzept-Visualisierung. Der QR-Code ist nur Dekoration, und die anderen Karten im Wallet sind neutrale Platzhalter.
