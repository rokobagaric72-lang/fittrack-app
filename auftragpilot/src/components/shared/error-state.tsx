"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({ title = "Etwas ist schiefgelaufen", onRetry }: { title?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-3xl bg-card shadow-card overflow-hidden px-6 py-12 text-center">
      <AlertTriangle className="mb-3 size-8 text-destructive" />
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Die Daten konnten nicht geladen werden. Bitte versuchen Sie es erneut. Bleibt der Fehler bestehen, wenden Sie
        sich an den Support.
      </p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <RotateCcw /> Erneut versuchen
        </Button>
      )}
    </div>
  );
}
