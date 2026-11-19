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
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold">Konto erstellen</h1>
        <p className="text-sm text-muted-foreground">
          Im nächsten Schritt richten Sie Ihren Betrieb ein. Zahlungsdaten sind nicht erforderlich.
        </p>
      </div>
      <RegisterForm next={next} email={email} />
      <p className="text-center text-sm text-muted-foreground">
        Bereits registriert?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-primary underline-offset-4 hover:underline">
          Anmelden
        </Link>
      </p>
    </div>
  );
}
