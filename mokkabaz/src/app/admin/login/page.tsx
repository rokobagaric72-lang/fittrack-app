import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin-Login", robots: { index: false } };

const ERRORS: Record<string, string> = {
  forbidden: "Dieses Konto hat keine Administratorrechte.",
  blocked: "Dieses Konto ist gesperrt.",
};

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { error, next } = await searchParams;
  const session = await getSession();
  if (session?.profile.role === "admin" && !session.profile.is_blocked) redirect("/admin");
  return (
    <AuthShell tone="dark" title="Verwaltung" subtitle="Geschützter Bereich für die Inhaber von Mokkabaz.">
      <LoginForm
        area="admin"
        allowMagicLink={false}
        next={typeof next === "string" ? next : "/admin"}
        initialError={typeof error === "string" ? ERRORS[error] : undefined}
      />
    </AuthShell>
  );
}
