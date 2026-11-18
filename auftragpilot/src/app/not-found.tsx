import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-semibold text-brand-accent">404</p>
      <h1 className="text-2xl font-semibold">Seite nicht gefunden</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        Der Eintrag existiert nicht oder gehört nicht zu Ihrem Betrieb.
      </p>
      <Button asChild className="mt-2">
        <Link href="/dashboard">Zum Dashboard</Link>
      </Button>
    </main>
  );
}
