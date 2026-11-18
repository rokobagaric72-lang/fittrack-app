import { verifySignature, SIGNATURE_HEADER } from "./signature";
import { callEventSchema, type TelephonyProvider, type TelephonyProviderId } from "./types";

/**
 * Generischer Adapter: dokumentiertes AuftragPilot-Webhook-Format (siehe
 * docs/INTEGRATIONEN.md). Anbieter ohne eigenen Adapter können es direkt oder
 * über eine Middleware wie n8n bedienen. Gilt erst nach dem ersten gültig
 * signierten Ereignis als „verbunden“.
 */
const generic: TelephonyProvider = {
  id: "generic",
  label: "Generischer Webhook (AuftragPilot-Format)",
  description: "Für Telefonieanbieter oder n8n-Workflows, die signierte Anrufereignisse im dokumentierten Format senden.",
  isDemo: false,
  verify: (raw, headers, secret, now) => verifySignature(raw, headers.get(SIGNATURE_HEADER), secret, now),
  parse: (payload) => callEventSchema.parse(payload),
};

/**
 * Demo-Adapter: identisches Format und identische Prüfung, aber alle Anrufe
 * werden als Demo gekennzeichnet. Es findet KEINE echte Telefonie statt.
 */
const demo: TelephonyProvider = {
  ...generic,
  id: "demo",
  label: "Demo-Modus (keine echte Telefonie)",
  description: "Simulierte Anrufe zum Testen der Verarbeitungskette. Erzeugte Anrufe sind als Demo markiert.",
  isDemo: true,
};

const PROVIDERS: Record<TelephonyProviderId, TelephonyProvider> = { generic, demo };

export function getTelephonyProvider(id: string): TelephonyProvider | null {
  return (PROVIDERS as Record<string, TelephonyProvider>)[id] ?? null;
}

export function listTelephonyProviders(): TelephonyProvider[] {
  return Object.values(PROVIDERS);
}
