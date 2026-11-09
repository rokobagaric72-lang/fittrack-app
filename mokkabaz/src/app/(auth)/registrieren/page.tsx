import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Registrieren" };

export default async function RegisterPage({ searchParams }: PageProps<"/registrieren">) {
  const { ref } = await searchParams;
  if (await getSession()) redirect("/karte");
  return (
    <AuthShell
      title="Ihre Stempelkarte"
      subtitle="Kostenlos, in 30 Sekunden erstellt – und der erste Stempel geht aufs Haus."
      footer={
        <>
          Bereits registriert?{" "}
          <Link href="/anmelden" className="font-semibold text-espresso-900 underline underline-offset-4">
            Anmelden
          </Link>
        </>
      }
    >
      <RegisterForm referralCode={typeof ref === "string" ? ref.slice(0, 20) : undefined} />
    </AuthShell>
  );
}
