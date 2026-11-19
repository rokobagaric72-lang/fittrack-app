import "server-only";
import { publicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isEmailConfigured, renderEmail, sendEmail } from "./resend";

type PrefKey = "email_urgent" | "email_new_inquiry" | "email_callbacks_due";

/** Empfänger mit ausdrücklicher Zustimmung (email_consent_at) für den jeweiligen Typ. */
async function consentingRecipients(workspaceId: string, pref: PrefKey, onlyUserIds?: string[]) {
  const admin = createSupabaseAdminClient();
  let q = admin
    .from("notification_preferences")
    .select("user_id, profile:profiles(email)")
    .eq("workspace_id", workspaceId)
    .eq(pref, true)
    .not("email_consent_at", "is", null);
  if (onlyUserIds?.length) q = q.in("user_id", onlyUserIds);
  const { data } = await q;
  return (data ?? []).map((r) => r.profile?.email).filter((e): e is string => Boolean(e));
}

/**
 * Benachrichtigt per E-Mail über eine dringende Anfrage.
 * Datenminimierung: Die E-Mail enthält keine Kundendaten, nur einen Link in die App.
 */
export async function notifyUrgentByEmail(workspaceId: string, leadId: string) {
  if (!isEmailConfigured()) return;
  const recipients = await consentingRecipients(workspaceId, "email_urgent");
  const content = renderEmail({
    title: "Dringende Anfrage eingegangen",
    paragraphs: [
      "In AuftragPilot AI ist eine als dringend oder Notfall eingestufte Anfrage eingegangen.",
      "Bitte prüfen Sie die Angaben zeitnah. Die Einstufung erfolgte automatisch und kann fehlerhaft sein.",
    ],
    cta: { label: "Anfrage öffnen", url: `${publicEnv.appUrl}/leads/${leadId}` },
  });
  await Promise.all(recipients.map((to) => sendEmail(to, "Dringende Anfrage – AuftragPilot AI", content)));
}

export async function notifyCallbacksDueByEmail(workspaceId: string, userIds: string[] | undefined, count: number) {
  if (!isEmailConfigured() || count === 0) return;
  const recipients = await consentingRecipients(workspaceId, "email_callbacks_due", userIds);
  const content = renderEmail({
    title: count === 1 ? "Ein Rückruf ist fällig" : `${count} Rückrufe sind fällig`,
    paragraphs: ["Bitte öffnen Sie die Rückrufliste, um die Kunden zurückzurufen."],
    cta: { label: "Rückrufe öffnen", url: `${publicEnv.appUrl}/rueckrufe` },
  });
  await Promise.all(recipients.map((to) => sendEmail(to, "Fällige Rückrufe – AuftragPilot AI", content)));
}

export async function notifyNewInquiryByEmail(workspaceId: string, leadId: string) {
  if (!isEmailConfigured()) return;
  const recipients = await consentingRecipients(workspaceId, "email_new_inquiry");
  const content = renderEmail({
    title: "Neue Anfrage eingegangen",
    paragraphs: ["Über die Telefonie-Integration ist eine neue Anfrage eingegangen. Bitte prüfen Sie die automatisch erfassten Angaben."],
    cta: { label: "Anfrage öffnen", url: `${publicEnv.appUrl}/leads/${leadId}` },
  });
  await Promise.all(recipients.map((to) => sendEmail(to, "Neue Anfrage – AuftragPilot AI", content)));
}
