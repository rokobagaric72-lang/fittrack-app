"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { markNotificationReadAction } from "@/server/actions/notifications";

/** Öffnet das Ziel einer Benachrichtigung und markiert sie als gelesen. */
export function NotificationLink({ id, href, unread, children }: { id: string; href: string | null; unread: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="block w-full cursor-pointer text-left"
      onClick={() =>
        startTransition(async () => {
          if (unread) await markNotificationReadAction({ id });
          if (href) router.push(href);
          else router.refresh();
        })
      }
    >
      {children}
    </button>
  );
}
