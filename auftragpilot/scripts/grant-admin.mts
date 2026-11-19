/**
 * Plattform-Admin-Recht vergeben: npm run admin:grant -- name@beispiel.de
 * Nutzt den Service-Role-Schlüssel aus .env.local (nur lokal/serverseitig ausführen).
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });
const email = process.argv[2]?.toLowerCase();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!email || !url || !key) {
  console.error("Aufruf: npm run admin:grant -- <email>  (benötigt NEXT_PUBLIC_SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY)");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await admin.from("profiles").update({ is_platform_admin: true }).eq("email", email).select("id");
if (error || !data?.length) {
  console.error("Kein Profil mit dieser E-Mail gefunden. Bitte zuerst registrieren.");
  process.exit(1);
}
await admin.from("audit_logs").insert({ action: "admin.granted_via_cli", entity_type: "profile", entity_id: data[0].id });
console.log(`✓ ${email} ist jetzt Plattform-Admin.`);
