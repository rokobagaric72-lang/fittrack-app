"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick"> & {
  action: () => Promise<ActionResult<unknown>>;
  successMessage?: string;
  confirm?: { title: string; description: string; confirmLabel?: string; destructive?: boolean };
  redirectTo?: string;
};

/** Button, der eine Server Action auslöst – mit Ladezustand, Toast und optionaler Rückfrage. */
export function ActionButton({ action, successMessage, confirm, redirectTo, children, disabled, ...props }: Props) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function run() {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        const msg = result.message ?? successMessage;
        if (msg) toast.success(msg);
        setOpen(false);
        if (redirectTo) router.push(redirectTo);
        else router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  const button = (
    <Button {...props} disabled={disabled || pending} onClick={confirm ? () => setOpen(true) : run}>
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  );

  if (!confirm) return button;
  return (
    <>
      {button}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              className={confirm.destructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                run();
              }}
            >
              {pending && <Loader2 className="animate-spin" />}
              {confirm.confirmLabel ?? "Bestätigen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
