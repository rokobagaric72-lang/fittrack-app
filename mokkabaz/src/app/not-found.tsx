import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <h1 className="font-display text-4xl font-semibold">Seite nicht gefunden</h1>
      <p className="text-coffee-800/75">Diese Seite gibt es leider nicht (mehr).</p>
      <ButtonLink href="/">Zur Startseite</ButtonLink>
    </main>
  );
}
