"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-display text-4xl font-semibold">Da ist etwas schiefgelaufen</h1>
      <p className="max-w-sm text-coffee-800/75">Bitte versuchen Sie es erneut. Bleibt der Fehler, sprechen Sie uns gern an.</p>
      <Button onClick={reset}>Erneut versuchen</Button>
    </main>
  );
}
