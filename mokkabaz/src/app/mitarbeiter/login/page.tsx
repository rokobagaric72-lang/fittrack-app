import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Mitarbeiter-Login", robots: { index: false } };

const ERRORS: Record<string, string> = {
  forbidden: "Dieses Konto hat keinen Zugang zum Mitarbeiterbereich.",
  blocked: "Dieses Konto ist gesperrt.",
};

export default async function StaffLoginPage({ searchParams }: PageProps<"/mitarbeiter/login">) {
  const { error, next } = await searchParams;
  const session = await getSession();
  if (session && ["staff", "admin"].includes(session.profile.role) && !session.profile.is_blocked) redirect("/mitarbeiter");
  return (
    <AuthShell tone="dark" title="Team-Bereich" subtitle="Anmeldung für Mitarbeiterinnen und Mitarbeiter von Mokkabaz.">
      <LoginForm
        area="staff"
        allowMagicLink={false}
        next={typeof next === "string" ? next : "/mitarbeiter"}
        initialError={typeof error === "string" ? ERRORS[error] : undefined}
      />
    </AuthShell>
  );
}
