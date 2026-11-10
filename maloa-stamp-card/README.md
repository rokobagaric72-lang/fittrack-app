# MA’LOA Digital Stamp Card

Digitale Stempelkarte für MA’LOA Hawaiian Poké Bowl – Apple-Wallet-inspiriert, Glassmorphism, Mobile First.

**Stack:** React 18 · TypeScript · Tailwind CSS 3 · Lucide Icons · Vite · Inter (self-hosted, kein Google-Fonts-Request; auf Apple-Geräten wird SF Pro genutzt)

```bash
cd maloa-stamp-card
npm install
npm run dev       # Entwicklung (http://localhost:5173)
npm run build     # Typecheck + Produktions-Build nach dist/
npm run preview   # Build lokal ansehen
```

## Aufbau

```
src/
  types/loyalty.ts        Datenmodell (readonly) + getProgress()
  data/loyaltyService.ts  Prototyp-Daten (Stempel 1 gesetzt) + HTTP-Variante für das Backend
  hooks/useStampCard.ts   Lädt die Karte – ohne Setter
  components/
    Header.tsx            Logo, „ALOHA!“, Headline
    StampCard.tsx         Wallet-Karte: 10 Felder, Detailzeile, Fortschritt
    StampSlot.tsx         Einzelnes Feld (leer / gestempelt / Reward-Feld 10)
    MaloaStamp.tsx        SVG-Stempel mit Tinten-Textur
    ProgressBar.tsx       Animierter, zugänglicher Fortschrittsbalken
    RewardCard.tsx        Reward „Deine 10. Bowl geht auf uns!“
    HowItWorks.tsx        3 Schritte: bestellen → Karte zeigen → Stempel
    AmbientBackground.tsx Lagunen-Hintergrund, Lichtfelder, Monstera-Silhouette
    BrandLogo.tsx         Original-Wortmarke + Monogramm
    brandPaths.ts         Vektorpfade der MA’LOA-Logos
```

## Sicherheit: Stempel nur serverseitig

Der Client ist **rein lesend**. Es gibt keine Funktion, keinen State-Setter und keinen Endpoint im Frontend, der Stempel vergibt.
Antippen eines Feldes zeigt nur Details an.

Geplanter Backend-Vertrag:

| Endpoint | Wer | Zweck |
| --- | --- | --- |
| `GET /api/loyalty/card` | Kund:in (Session) | Karte lesen – Antwort entspricht `StampCard` |
| `POST /api/loyalty/stamps` | Kassensystem (Mitarbeiter-Auth) | Stempel vergeben – mit Kauf-Referenz und Idempotency-Key, Validierung & Rate-Limit serverseitig |

Umstellung auf das Backend: in `useStampCard()` `createHttpLoyaltyService()` statt `prototypeLoyaltyService` übergeben.

## Branding

Wortmarke „ma’loa“, Unterzeile und das runde „m“-Monogramm sind aus den Original-Logodateien von
maloa.com vektorisiert (`src/components/brandPaths.ts`). Farben nach maloa.com: Petrol `#004443`,
Logo-Grün `#1a483e`, Gold `#b3936d`, Hellgrau-Mint `#d8e2e2` (siehe `tailwind.config.js`).

Die Website nutzt Brandon Grotesque (lizenzpflichtig). Hier wird stattdessen SF Pro (Apple-Geräte)
bzw. Inter verwendet. Mit gültiger Webfont-Lizenz kann Brandon in `tailwind.config.js` ergänzt werden.

## Werbevideo

`promo.html` ist eine animierte 9:16-Szene (ca. 26 s) aus den echten Komponenten der Stempelkarte:
Logo-Intro → Headline → Karte füllt sich bis 9/10 → Reward → „So einfach geht’s“ → Abschluss.
Das Auffüllen der Stempel ist dort reine Inszenierung.

```bash
npm run build && npm run preview          # Terminal 1
npm run render:promo                      # Terminal 2 → promo/maloa-stempelkarte-promo.mp4
```

Das Render-Skript (`scripts/render-promo.cjs`) steuert jede Animation bildgenau an und erzeugt
ein H.264-MP4 in 1080×1920 mit 30 fps. Benötigt Playwright (Chromium) und ffmpeg.
Das Video hat keine Tonspur.

### Wallet-Konzeptvideo

`wallet.html` zeigt die Stempelkarte als Wallet-Pass auf einem iPhone (9:16, 26 s): Wallet-Übersicht →
Pass öffnen → QR-Scan an der Kasse → Stempel + Mitteilung → bis zur Gratis-Bowl → Abschluss.
Rendern mit `npm run render:wallet` → `promo/maloa-wallet-konzept.mp4`.
