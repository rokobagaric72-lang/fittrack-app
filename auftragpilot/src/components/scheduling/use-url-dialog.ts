"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Dialogzustand über URL-Parameter (teilbare Links, Zurück-Taste funktioniert). */
export function useUrlDialog(keys: string[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const close = useCallback(() => {
    const next = new URLSearchParams(params.toString());
    keys.forEach((k) => next.delete(k));
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [keys, params, pathname, router]);
  return { close };
}
