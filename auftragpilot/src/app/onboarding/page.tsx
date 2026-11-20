import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getWorkspaceContext, requireUser } from "@/server/auth/context";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Betrieb einrichten" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const { supabase, user } = await requireUser();
  const sp = await searchParams;
  const ctx = await getWorkspaceContext();
  if (ctx && sp.neu !== "1") redirect("/dashboard");
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();

  return (
    <main className="min-h-dvh px-4 py-12">
      <div className="appear mx-auto max-w-xl space-y-8">
        <Logo />
        <Card>
          <CardHeader>
            <CardTitle className="text-[28px] font-bold tracking-[-0.03em]">Erzählen Sie uns von Ihrem Betrieb.</CardTitle>
            <CardDescription>
              Diese Angaben nutzen wir für Ihr Unternehmensprofil und den Telefonassistenten. Sie können alles später in
              den Einstellungen ändern.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OnboardingForm defaults={{ contactName: profile?.full_name ?? "", email: user.email }} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
