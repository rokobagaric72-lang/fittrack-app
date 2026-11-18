import "server-only";
import { z } from "zod";

/**
 * Serverseitige Konfiguration. Alle Werte optional – fehlende Integrationen
 * werden in der UI als „nicht verbunden“ angezeigt, statt Funktionen vorzutäuschen.
 */
const schema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  APP_ENCRYPTION_KEY: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(16).optional(),
  PLATFORM_ADMIN_EMAILS: z.string().optional(),
  ALLOW_DEMO_DATA: z.enum(["true", "false"]).optional(),

  LLM_PROVIDER: z.enum(["none", "anthropic"]).optional(),
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
  ANTHROPIC_MODEL: z.string().min(1).optional(),

  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(3).optional(),

  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_PRICE_STARTER: z.string().min(1).optional(),
  STRIPE_PRICE_PROFESSIONAL: z.string().min(1).optional(),
  STRIPE_PRICE_BUSINESS: z.string().min(1).optional(),
  STRIPE_ALLOW_LIVE: z.enum(["true", "false"]).optional(),
});

export type ServerEnv = z.infer<typeof schema>;

function emptyToUndefined(source: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const key of Object.keys(schema.shape)) {
    const v = source[key];
    out[key] = v === undefined || v.trim() === "" ? undefined : v.trim();
  }
  return out;
}

export function serverEnv(): ServerEnv {
  const parsed = schema.safeParse(emptyToUndefined(process.env));
  if (!parsed.success) {
    // Keine Werte loggen – nur die betroffenen Variablennamen.
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Ungültige Server-Konfiguration: ${names}`);
  }
  return parsed.data;
}

export function demoDataAllowed(): boolean {
  const v = serverEnv().ALLOW_DEMO_DATA;
  if (v) return v === "true";
  return process.env.NODE_ENV !== "production";
}

export function platformAdminAllowlist(): string[] {
  return (serverEnv().PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
