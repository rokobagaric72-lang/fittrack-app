# Browns & Butter – Digitale Stempelkarte

Eine digitale Stempelkarte für Browns & Butter im Apple-Wallet-Stil, mobile-first für iPhone Safari gebaut. Die Oberfläche ist komplett auf Deutsch, und jeder gesammelte Stempel ist ein kleiner Cookie.

**Stack:** React 18 · TypeScript · Tailwind CSS · Lucide Icons · Vite, dazu ein kleines Node-Backend ohne Abhängigkeiten.

| iPhone | Desktop |
| --- | --- |
| ![iPhone](docs/iphone.png) | ![Desktop](docs/desktop.png) |

## Starten

```bash
cd browns-butter-loyalty
npm install

# Terminal 1 – Backend (nur hier werden Stempel vergeben)
STAFF_API_KEY=<langer-zufallsschlüssel> npm run server   # http://localhost:8787

# Terminal 2 – Frontend
npm run dev                                              # http://localhost:5173 (leitet /api an Port 8787 weiter)
```

Ist kein Backend erreichbar, zeigt die App einen **Vorschaumodus** mit 1/10 Stempeln. Er ist nur lesbar, und ein Hinweis im Footer weist darauf hin.

## Komponenten

`src/components/`: `Header`, `LoyaltyCard`, `StampGrid` (+ `Stamp`, `CookieStamp`), `ProgressBar`, `RewardSection`, `WalletButton`, `HowItWorks`, `Footer`, `BrandLogo`, `CookieArt`.

- Standardwerte: `src/config/loyalty.ts` (`TOTAL_STAMPS = 10`, `INITIAL_STAMPS = 1`)
- Datenzugriff (nur lesend): `src/services/loyaltyService.ts`
- Live-Aktualisierung: Die Karte lädt alle 15 s neu und jedes Mal, wenn die Seite wieder sichtbar wird. Neue Cookie-Stempel springen animiert auf die Karte.

## Sicherheitsmodell

- Bei der Ausgabe einer Karte erhält der Kunde einen undurchsichtigen **Lese-Token**. Auf dem Server liegt nur dessen SHA-256-Hash. Der Token erlaubt nur das Lesen der eigenen Karte.
- Das Frontend kann **keine** Stempel hinzufügen.
- Stempel gibt es nur über die Mitarbeiter-API mit dem Header `X-Staff-Key` (zeitkonstanter Vergleich). Ist `STAFF_API_KEY` nicht gesetzt, ist die Mitarbeiter-API abgeschaltet.
- Den Willkommensstempel (1/10) setzt der Server bei der Ausgabe der Karte.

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

`server/config.json`: `totalStamps`, `initialStamps`, `reward.title`, `reward.description`, `reward.imageUrl` (ein Produktfoto; ohne Foto wird die eingebaute Cookie-Grafik genutzt).

## Apple Wallet (vorbereitet)

Der Button „Zu Apple Wallet hinzufügen“ ist **nur aktiv**, wenn das Backend `walletPass.available: true` mit einer URL liefert. Das passiert nur, wenn diese Werte gesetzt sind:
`WALLET_PASS_ENABLED=true`, `WALLET_PASS_TYPE_ID`, `WALLET_TEAM_ID`, `WALLET_CERT_PATH` (eine vorhandene Datei).

Der Pass selbst muss noch gebaut werden: ein signiertes `.pkpass` (Pass-Type-ID-Zertifikat aus dem Apple-Developer-Konto, WWDR-Zertifikat, zum Beispiel mit `passkit-generator`) in der Route `/api/wallet/pass`, ausgeliefert mit `Content-Type: application/vnd.apple.pkpass`. Bis dahin antwortet die Route mit `501`, und der Button bleibt deaktiviert. Es gibt keine vorgetäuschte Wallet-Funktion.

## Branding

Der Schriftzug `BROWNS & BUTTER` (`BrandLogo.tsx`) und die Cookie-Grafiken (`CookieArt.tsx`, `CookieStamp.tsx`) sind im Code gebaut. Ersetze sie durch das offizielle Logo und echte Produktfotos: Jede Verwendung des Logos läuft über `BrandLogo`.

## Promo-Video (Apple-Wallet-Konzept)

`promo/browns-butter-wallet.mp4`: 1080×1920, 30 fps, 26,5 s, Hochformat (Reels/Stories/TikTok), komplett auf Deutsch. Ein Standbild daraus liegt als `promo/poster.png` bei.
Ablauf: Intro → Prämienseite → „Zu Apple Wallet hinzufügen“ → Fenster zum Hinzufügen → Pass landet im Wallet → Scan an der Kasse → Mitteilung über einen neuen Stempel → 10/10, Belohnung freigeschaltet → Outro.

- Live im Browser ansehen: `promo/wallet-promo.html` öffnen (läuft als Schleife)
- Neu rendern: `node promo/render-video.cjs` (braucht Playwright und ffmpeg; bildgenau, keine Bildschirmaufnahme)
- Standbilder: `node promo/render-video.cjs --stills 5,10,16 <ordner>`

Das Video ist eine Konzept-Visualisierung. Der QR-Code ist nur Dekoration, und die anderen Karten im Wallet sind neutrale Platzhalter.
