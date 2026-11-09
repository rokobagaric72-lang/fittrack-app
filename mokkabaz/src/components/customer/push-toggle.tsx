"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type Status = "loading" | "unsupported" | "not-configured" | "denied" | "off" | "on";

/** Push-Mitteilungen nur nach ausdrücklicher Einwilligung (Opt-in). */
export function PushToggle({ vapidKey, consent }: { vapidKey: string; consent: boolean }) {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!vapidKey) return setStatus("not-configured");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setStatus("unsupported");
      }
      if (Notification.permission === "denied") return setStatus("denied");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setStatus(sub && consent ? "on" : "off");
    })();
  }, [vapidKey, consent]);

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error();
      setStatus("on");
    } catch {
      setError("Aktivierung fehlgeschlagen. Auf dem iPhone funktionieren Mitteilungen nur, wenn die Karte zum Home-Bildschirm hinzugefügt wurde.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      await (await reg?.pushManager.getSubscription())?.unsubscribe();
      await fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" } });
      setStatus("off");
    } finally {
      setBusy(false);
    }
  }

  const text: Record<Status, string> = {
    loading: "Status wird geprüft …",
    unsupported:
      "Ihr Browser unterstützt keine Push-Mitteilungen. Auf dem iPhone: Karte über „Teilen → Zum Home-Bildschirm“ installieren und dort öffnen.",
    "not-configured": "Push-Mitteilungen sind derzeit nicht verfügbar. Neue Prämien sehen Sie direkt auf Ihrer Karte.",
    denied: "Mitteilungen wurden in Ihren Browser-Einstellungen blockiert. Sie können sie dort wieder erlauben.",
    off: "Wir benachrichtigen Sie, sobald eine Prämie für Sie bereitliegt – nur mit Ihrer Einwilligung, jederzeit abschaltbar.",
    on: "Mitteilungen sind aktiv. Wir melden uns, sobald eine Prämie bereitliegt.",
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-coffee-800/80">{text[status]}</p>
      {error && <p className="text-sm text-danger-600">{error}</p>}
      {status === "off" && (
        <Button size="sm" onClick={enable} loading={busy}>
          Mitteilungen aktivieren
        </Button>
      )}
      {status === "on" && (
        <Button size="sm" variant="secondary" onClick={disable} loading={busy}>
          Mitteilungen deaktivieren
        </Button>
      )}
    </div>
  );
}
