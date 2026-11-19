import type { Metadata } from "next";
import { NotificationPrefsForm } from "@/components/settings/forms";
import { isEmailConfigured } from "@/integrations/email/resend";
import { requireWorkspace } from "@/server/auth/context";

export const metadata: Metadata = { title: "Benachrichtigungen" };

export default async function NotificationSettingsPage() {
  const ctx = await requireWorkspace();
  const { data: p } = await ctx.supabase.from("notification_preferences").select("*")
    .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id).maybeSingle();
  return (
    <NotificationPrefsForm
      emailConfigured={isEmailConfigured()}
      defaults={{
        emailNewInquiry: p?.email_new_inquiry ?? false,
        emailUrgent: p?.email_urgent ?? false,
        emailCallbacksDue: p?.email_callbacks_due ?? false,
        consent: Boolean(p?.email_consent_at),
      }}
    />
  );
}
