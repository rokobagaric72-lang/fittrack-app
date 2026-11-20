import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "./forgot-form";

export const metadata: Metadata = { title: "Passwort vergessen" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em]">Passwort zurücksetzen</h1>
        <p className="text-[15px] leading-snug text-muted-foreground">
          Geben Sie Ihre E-Mail-Adresse ein. Sie erhalten einen Link zum Festlegen eines neuen Passworts.
        </p>
      </div>
      <ForgotPasswordForm />
      <p className="text-center text-[15px]">
        <Link href="/login" className="text-muted-foreground underline-offset-4 hover:underline">
          Zurück zur Anmeldung
        </Link>
      </p>
    </div>
  );
}
