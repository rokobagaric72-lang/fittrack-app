"use client";

import { useState, useTransition } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";

/** Bestätigung durch Eintippen eines Werts (Name/E-Mail) für irreversible Aktionen. */
export function DangerZone({
  title,
  description,
  confirmValue,
  confirmLabel,
  buttonLabel,
  action,
}: {
  title: string;
  description: string;
  confirmValue: string;
  confirmLabel: string;
  buttonLabel: string;
  action: (value: string) => Promise<ActionResult>;
}) {
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const id = `confirm-${title.replace(/\W/g, "")}`;
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive"><TriangleAlert className="size-4" /> {title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-1.5">
          <Label htmlFor={id}>{confirmLabel}</Label>
          <Input id={id} value={value} onChange={(e) => setValue(e.target.value)} placeholder={confirmValue} autoComplete="off" />
        </div>
        <Button
          variant="destructive"
          disabled={pending || value.trim().toLowerCase() !== confirmValue.toLowerCase()}
          onClick={() =>
            startTransition(async () => {
              const r = await action(value);
              if (!r.ok) toast.error(r.error);
            })
          }
        >
          {pending && <Loader2 className="animate-spin" />} {buttonLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
