import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Registrieren" };

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold">Konto erstellen</h1>
        <p className="text-sm text-muted-foreground">
          Im nächsten Schritt richten Sie Ihren Betrieb ein. Zahlungsdaten sind nicht erforderlich.
        </p>
      </div>
      <RegisterForm />
      <p className="text-center text-sm text-muted-foreground">
        Bereits registriert?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Anmelden
        </Link>
      </p>
    </div>
  );
}
