import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = { title: "Neues Passwort" };

export default function ResetPasswordPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-[30px] leading-tight font-bold tracking-[-0.03em]">Neues Passwort festlegen</h1>
        <p className="text-[15px] leading-snug text-muted-foreground">Wählen Sie ein sicheres Passwort für Ihr Konto.</p>
      </div>
      <ResetPasswordForm />
    </div>
  );
}
