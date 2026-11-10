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
    BrandLogo.tsx         Wortmarke + Bildmarke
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

## Hinweis zum Branding

maloa.com war aus der Entwicklungsumgebung nicht erreichbar. Wortmarke, Bildmarke und Farbpalette
sind daher eine markennahe Umsetzung. Für den Livegang die offiziellen Logo-Dateien (SVG) in
`BrandLogo.tsx` / `public/favicon.svg` einsetzen und die Farben in `tailwind.config.js` abgleichen.
