import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Anmelden" };

const ERRORS: Record<string, string> = {
  link: "Der Anmeldelink ist ungültig oder abgelaufen. Bitte fordern Sie einen neuen an.",
  forbidden: "Bitte melden Sie sich an.",
};

export default async function LoginPage({ searchParams }: PageProps<"/anmelden">) {
  const { next, error } = await searchParams;
  if (await getSession()) redirect(typeof next === "string" ? next : "/karte");
  return (
    <AuthShell
      title="Willkommen zurück"
      subtitle="Melden Sie sich an, um Ihre Stempelkarte zu öffnen."
      footer={
        <>
          Noch keine Karte?{" "}
          <Link href="/registrieren" className="font-semibold text-espresso-900 underline underline-offset-4">
            Jetzt kostenlos registrieren
          </Link>
        </>
      }
    >
      <LoginForm area="customer" next={typeof next === "string" ? next : undefined} initialError={typeof error === "string" ? ERRORS[error] : undefined} />
    </AuthShell>
  );
}
