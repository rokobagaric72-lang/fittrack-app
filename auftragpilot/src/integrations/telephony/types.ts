import { z } from "zod";

/**
 * Normalisiertes Anrufereignis – das interne Format, in das jeder
 * Telefonie-Adapter eingehende Anbieter-Payloads übersetzt.
 */
export const callEventSchema = z.object({
  event_id: z.string().min(1).max(200),
  type: z.enum(["call.completed", "call.missed", "voicemail.received"]),
  call: z.object({
    external_id: z.string().min(1).max(200),
    direction: z.enum(["inbound", "outbound"]).default("inbound"),
    started_at: z.iso.datetime({ offset: true }),
    duration_seconds: z.number().int().min(0).max(86_400).default(0),
    caller_name: z.string().max(160).nullish(),
    caller_phone: z.string().max(40).nullish(),
    summary: z.string().max(10_000).nullish(),
    transcript: z.string().max(100_000).nullish(),
    /** true nur, wenn der Anbieter eine rechtmäßige Erfassung (z. B. Einwilligung) dokumentiert */
    transcript_consent: z.boolean().default(false),
  }),
});

export type CallEvent = z.infer<typeof callEventSchema>;

export type VerifyResult = { ok: true } | { ok: false; reason: "missing_signature" | "bad_format" | "expired" | "mismatch" };

export interface TelephonyProvider {
  readonly id: TelephonyProviderId;
  readonly label: string;
  readonly description: string;
  /** Prüft die Signatur über den unveränderten Roh-Body. */
  verify(rawBody: string, headers: Headers, secret: string, now?: number): VerifyResult;
  /** Übersetzt den (bereits verifizierten) Payload in ein CallEvent. */
  parse(payload: unknown): CallEvent;
  /** Anrufe dieses Providers werden als Demo-Daten markiert. */
  readonly isDemo: boolean;
}

export const TELEPHONY_PROVIDER_IDS = ["generic", "demo"] as const;
export type TelephonyProviderId = (typeof TELEPHONY_PROVIDER_IDS)[number];
