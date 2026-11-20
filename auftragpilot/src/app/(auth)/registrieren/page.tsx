import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Registrieren" };

export default async function RegisterPage({ searchParams }: PageProps<"/registrieren">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const email = typeof sp.email === "string" ? sp.email : undefined;
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em]">Mehr Zeit fürs Handwerk.</h1>
        <p className="text-[15px] leading-snug text-muted-foreground">
          Konto erstellen, Betrieb einrichten, loslegen. Keine Zahlungsdaten nötig.
        </p>
      </div>
      <RegisterForm next={next} email={email} />
      <p className="text-center text-[15px] text-muted-foreground">
        Bereits registriert?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-primary underline-offset-4 hover:underline">
          Anmelden
        </Link>
      </p>
    </div>
  );
}
