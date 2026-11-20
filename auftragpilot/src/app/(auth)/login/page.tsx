import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const error = typeof sp.fehler === "string" ? sp.fehler : undefined;
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em]">Schön, dass Sie wieder da sind.</h1>
        <p className="text-[15px] leading-snug text-muted-foreground">Melden Sie sich an, um Ihren Tag zu starten.</p>
      </div>
      <LoginForm next={next} linkError={error} />
      <p className="text-center text-[15px] text-muted-foreground">
        Noch kein Konto?{" "}
        <Link href="/registrieren" className="font-medium text-primary underline-offset-4 hover:underline">
          Jetzt registrieren
        </Link>
      </p>
    </div>
  );
}
