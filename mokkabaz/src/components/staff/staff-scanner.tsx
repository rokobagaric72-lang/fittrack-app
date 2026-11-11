"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type QrScannerType from "qr-scanner";
import { StampGrid } from "@/components/card/stamp-grid";
import { GiftIcon } from "@/components/card/coffee-cup";
import { Button, Spinner } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { formatDate, formatRelative } from "@/lib/format";
import { REWARD_SOURCE_LABEL } from "@/lib/messages";

interface ScanResult {
  ok: true;
  session: { id: string; expires_at: string; stamped: boolean; stamp_count: number | null };
  customer: { name: string; member_since: string; blocked: boolean };
  card: {
    short_code: string;
    stamps: number;
    required: number;
    lifetime_stamps: number;
    last_stamp_at: string | null;
    cooldown_seconds: number;
  };
  max_stamps_per_scan: number;
  rewards: { id: string; title: string; description: string; source: string; earned_at: string; expires_at: string | null }[];
}

interface StampResult {
  ok: true;
  duplicate: boolean;
  awarded: number;
  bonus: { title: string; stamps: number }[];
  stamps: number;
  required: number;
  new_rewards: { id: string; title: string }[];
}

type Phase =
  | { name: "scanning" }
  | { name: "loading" }
  | { name: "customer"; data: ScanResult }
  | { name: "stamped"; data: ScanResult; result: StampResult };

async function postJson<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string; error?: string; retryAfter?: number }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return { ok: false, message: data.message ?? "Fehler bei der Anfrage.", error: data.error, retryAfter: data.retryAfter };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, message: "Keine Verbindung. Bitte Internet prüfen und erneut versuchen." };
  }
}

export function StaffScanner() {
  const [phase, setPhase] = useState<Phase>({ name: "scanning" });
  const [error, setError] = useState<string | null>(null);

  const openCard = useCallback(async (payload: { token: string } | { code: string }) => {
    setPhase({ name: "loading" });
    setError(null);
    const res = await postJson<ScanResult>("/api/staff/scan", payload);
    if (!res.ok) {
      setError(res.message);
      setPhase({ name: "scanning" });
      if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
      return;
    }
    if (navigator.vibrate) navigator.vibrate(40);
    setPhase({ name: "customer", data: res.data });
  }, []);

  const reset = useCallback(() => {
    setError(null);
    setPhase({ name: "scanning" });
  }, []);

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-danger-600/15 p-4 text-sm text-[#f3b3a6] ring-1 ring-danger-600/30">
          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" strokeLinecap="round" /></svg>
          <span>{error}</span>
        </div>
      )}

      {(phase.name === "scanning" || phase.name === "loading") && (
        <ScannerView onToken={(token) => openCard({ token })} onCode={(code) => openCard({ code })} busy={phase.name === "loading"} />
      )}

      {phase.name === "customer" && (
        <CustomerPanel
          data={phase.data}
          onCancel={reset}
          onStamped={(result) => setPhase({ name: "stamped", data: phase.data, result })}
          onUpdate={(data) => setPhase({ name: "customer", data })}
        />
      )}

      {phase.name === "stamped" && <StampedView data={phase.data} result={phase.result} onNext={reset} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function ScannerView({ onToken, onCode, busy }: { onToken: (t: string) => void; onCode: (c: string) => void; busy: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const handledRef = useRef(false);
  const [camState, setCamState] = useState<"starting" | "running" | "error">("starting");
  const [camError, setCamError] = useState<string>("");
  const [code, setCode] = useState("");
  const [torch, setTorch] = useState<{ available: boolean; on: boolean }>({ available: false, on: false });
  const onTokenRef = useRef(onToken);
  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  // Nach einer abgelehnten Prüfung (busy → false) weiter scannen
  const wasBusy = useRef(busy);
  useEffect(() => {
    if (wasBusy.current && !busy && scannerRef.current) {
      handledRef.current = false;
      scannerRef.current.start().catch(() => undefined);
    }
    wasBusy.current = busy;
  }, [busy]);

  useEffect(() => {
    let disposed = false;
    handledRef.current = false;
    (async () => {
      try {
        const { default: QrScanner } = await import("qr-scanner");
        if (disposed || !videoRef.current) return;
        const scanner = new QrScanner(
          videoRef.current,
          (result) => {
            if (handledRef.current) return;
            const data = result.data.trim();
            if (!data.startsWith("MKB1.") && !data.startsWith("MKBW1.")) return; // fremde QR-Codes ignorieren
            handledRef.current = true;
            scanner.stop();
            onTokenRef.current(data);
          },
          {
            preferredCamera: "environment",
            highlightScanRegion: true,
            highlightCodeOutline: true,
            maxScansPerSecond: 10,
            returnDetailedScanResult: true,
            // Großzügiger Scanbereich (90 % der kürzeren Bildseite), damit der Code
            // nicht exakt mittig gehalten werden muss.
            calculateScanRegion: (video) => {
              const size = Math.round(0.9 * Math.min(video.videoWidth, video.videoHeight));
              const scale = size > 800 ? 800 / size : 1;
              return {
                x: Math.round((video.videoWidth - size) / 2),
                y: Math.round((video.videoHeight - size) / 2),
                width: size,
                height: size,
                downScaledWidth: Math.round(size * scale),
                downScaledHeight: Math.round(size * scale),
              };
            },
          },
        );
        scannerRef.current = scanner;
        await scanner.start();
        if (disposed) return scanner.destroy();
        setCamState("running");
        setTorch({ available: await scanner.hasFlash().catch(() => false), on: false });
      } catch (err) {
        if (disposed) return;
        setCamState("error");
        const msg = String(err);
        setCamError(
          /permission|notallowed/i.test(msg)
            ? "Kamerazugriff wurde verweigert. Bitte in den Browser-Einstellungen erlauben."
            : /secure|https/i.test(msg)
              ? "Die Kamera funktioniert nur über eine sichere Verbindung (HTTPS)."
              : "Keine Kamera gefunden. Bitte Kartencode manuell eingeben.",
        );
      }
    })();
    return () => {
      disposed = true;
      scannerRef.current?.destroy();
      scannerRef.current = null;
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-black ring-1 ring-cream-100/10">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {camState !== "running" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-cream-100/80">
            {camState === "starting" ? <Spinner className="h-8 w-8" /> : <p className="text-sm">{camError}</p>}
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink-950/70">
            <Spinner className="h-10 w-10 text-gold-400" />
          </div>
        )}
        {camState === "running" && !busy && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-4 text-sm">
            <span className="text-cream-100/80">QR-Code des Kunden ins Bild halten</span>
            {torch.available && (
              <button
                onClick={async () => {
                  await scannerRef.current?.toggleFlash();
                  setTorch((t) => ({ ...t, on: !t.on }));
                }}
                className={cn("rounded-full px-3 py-1.5 text-xs font-semibold ring-1", torch.on ? "bg-gold-400 text-ink-950 ring-gold-400" : "ring-cream-100/30")}
              >
                Licht
              </button>
            )}
          </div>
        )}
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^[0-9a-f]{4}-?[0-9a-f]{4}$/i.test(code.trim())) onCode(code.trim());
        }}
      >
        <label htmlFor="code" className="sr-only">
          Kartencode
        </label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Kartencode, z. B. 7F3A-92QD"
          maxLength={9}
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 min-w-0 flex-1 rounded-2xl bg-cream-100/8 px-4 font-mono text-[16px] tracking-widest text-cream-100 ring-1 ring-cream-100/15 placeholder:font-sans placeholder:tracking-normal placeholder:text-cream-100/35 focus:ring-gold-400 focus:outline-none"
        />
        <Button type="submit" variant="gold" disabled={busy || !/^[0-9a-f]{4}-?[0-9a-f]{4}$/i.test(code.trim())}>
          Öffnen
        </Button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function CustomerPanel({
  data,
  onCancel,
  onStamped,
  onUpdate,
}: {
  data: ScanResult;
  onCancel: () => void;
  onStamped: (r: StampResult) => void;
  onUpdate: (d: ScanResult) => void;
}) {
  const [count, setCount] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [redeemId, setRedeemId] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(data.card.cooldown_seconds);
  // Ein Idempotenzschlüssel pro Kunde/Scan: Doppelklicks & Retries buchen nie doppelt
  const idemKey = useRef<string>(crypto.randomUUID());

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const alreadyStamped = data.session.stamped;
  const disabled = data.customer.blocked || alreadyStamped || cooldown > 0;

  async function stamp() {
    setBusy(true);
    setMessage(null);
    const res = await postJson<StampResult>("/api/staff/stamp", {
      sessionId: data.session.id,
      count,
      idempotencyKey: idemKey.current,
    });
    setBusy(false);
    if (!res.ok) {
      if (res.error === "cooldown" && res.retryAfter) setCooldown(res.retryAfter);
      setMessage(res.message);
      return;
    }
    if (navigator.vibrate) navigator.vibrate([30, 40, 80]);
    onStamped(res.data);
  }

  async function redeem(rewardId: string) {
    setBusy(true);
    setMessage(null);
    const res = await postJson<{ reward: { title: string } }>("/api/staff/redeem", { sessionId: data.session.id, rewardId });
    setBusy(false);
    setRedeemId(null);
    if (!res.ok) {
      setMessage(res.message);
      return;
    }
    onUpdate({ ...data, rewards: data.rewards.filter((r) => r.id !== rewardId) });
    setMessage(`✓ „${res.data.reward.title}“ eingelöst.`);
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="rounded-[2rem] bg-cream-50 p-6 text-espresso-900 shadow-lift">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[0.65rem] font-semibold tracking-[0.2em] text-caramel-600 uppercase">Kunde</div>
            <div className="truncate font-display text-3xl font-semibold">{data.customer.name}</div>
            <div className="text-xs text-coffee-800/60">
              Karte {data.card.short_code} · seit {formatDate(data.customer.member_since)} · letzter Stempel{" "}
              {formatRelative(data.card.last_stamp_at)}
            </div>
          </div>
          <button onClick={onCancel} className="rounded-full bg-cream-200 p-2" aria-label="Abbrechen">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="mt-5">
          <StampGrid stamps={data.card.stamps} required={data.card.required} tone="light" size="sm" />
          <div className="mt-3 text-sm text-coffee-800/75">
            <strong className="text-espresso-900">{data.card.stamps}</strong> von {data.card.required} Stempeln ·{" "}
            {data.card.lifetime_stamps} insgesamt
          </div>
        </div>

        {data.customer.blocked && (
          <div className="mt-4 rounded-2xl bg-danger-600/10 p-3 text-sm font-semibold text-danger-600">
            Konto gesperrt – keine Stempel oder Prämien möglich.
          </div>
        )}
        {alreadyStamped && (
          <div className="mt-4 rounded-2xl bg-cream-200 p-3 text-sm">
            Für diesen Scan wurden bereits {data.session.stamp_count} Stempel vergeben.
          </div>
        )}
        {!alreadyStamped && cooldown > 0 && !data.customer.blocked && (
          <div className="mt-4 rounded-2xl bg-gold-400/20 p-3 text-sm text-caramel-700">
            Diese Karte wurde gerade gestempelt. Nächster Stempel möglich in{" "}
            <strong className="tabular-nums">
              {Math.floor(cooldown / 60)}:{String(cooldown % 60).padStart(2, "0")}
            </strong>{" "}
            Min. Mehrere Getränke? Bitte gesammelt in einem Scan vergeben.
          </div>
        )}

        {!data.customer.blocked && !alreadyStamped && (
          <div className="mt-5">
            <div className="mb-2 text-sm font-semibold">Anzahl Stempel</div>
            <div className="flex items-center gap-2">
              <div className="flex shrink-0 items-center rounded-full bg-cream-200 p-1">
                <button
                  className="h-11 w-10 rounded-full text-2xl font-semibold disabled:opacity-30"
                  onClick={() => setCount((c) => Math.max(1, c - 1))}
                  disabled={count <= 1}
                  aria-label="Weniger"
                >
                  −
                </button>
                <span className="w-8 text-center font-display text-3xl font-semibold tabular-nums" aria-live="polite">
                  {count}
                </span>
                <button
                  className="h-11 w-10 rounded-full text-2xl font-semibold disabled:opacity-30"
                  onClick={() => setCount((c) => Math.min(data.max_stamps_per_scan, c + 1))}
                  disabled={count >= data.max_stamps_per_scan}
                  aria-label="Mehr"
                >
                  +
                </button>
              </div>
              <Button size="lg" className="h-14 min-w-0 flex-1 px-4" onClick={stamp} loading={busy} disabled={disabled}>
                {count === 1 ? "Stempeln" : `${count}× stempeln`}
              </Button>
            </div>
          </div>
        )}
        {message && <p className={cn("mt-3 text-sm font-semibold", message.startsWith("✓") ? "text-success-600" : "text-danger-600")}>{message}</p>}
      </div>

      {data.rewards.length > 0 && !data.customer.blocked && (
        <div className="space-y-3">
          <div className="text-sm font-semibold text-cream-100/70">Offene Prämien ({data.rewards.length})</div>
          {data.rewards.map((r) => (
            <div key={r.id} className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-gold-400 to-latte-500 p-4 text-ink-950">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-espresso-900 text-gold-400">
                <GiftIcon />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold leading-tight">{r.title}</div>
                <div className="text-xs opacity-75">
                  {REWARD_SOURCE_LABEL[r.source]}
                  {r.expires_at && ` · bis ${formatDate(r.expires_at)}`}
                </div>
              </div>
              {redeemId === r.id ? (
                <div className="flex gap-1.5">
                  <Button size="sm" onClick={() => redeem(r.id)} loading={busy}>
                    Bestätigen
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRedeemId(null)}>
                    Nein
                  </Button>
                </div>
              ) : (
                <Button size="sm" onClick={() => setRedeemId(r.id)}>
                  Einlösen
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <Button variant="outline-light" className="w-full" onClick={onCancel}>
        Nächster Kunde
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function StampedView({ data, result, onNext }: { data: ScanResult; result: StampResult; onNext: () => void }) {
  const bonusTotal = result.bonus.reduce((s, b) => s + b.stamps, 0);
  return (
    <div className="animate-pop space-y-4">
      <div className="rounded-[2rem] bg-cream-50 p-6 text-center text-espresso-900 shadow-lift">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-600 text-white">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
        </div>
        <h2 className="mt-4 font-display text-3xl font-semibold">
          +{result.awarded} {result.awarded === 1 ? "Stempel" : "Stempel"} für {data.customer.name.split(" ")[0]}
        </h2>
        {result.duplicate && <p className="mt-1 text-sm text-coffee-800/70">(bereits gebucht – keine Doppelvergabe)</p>}
        {bonusTotal > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {result.bonus.map((b) => (
              <Badge key={b.title} tone="moss">
                +{b.stamps} {b.title}
              </Badge>
            ))}
          </div>
        )}
        <div className="mx-auto mt-6 max-w-xs">
          <StampGrid stamps={result.stamps} required={result.required} tone="light" size="sm" animateFrom={Math.max(0, result.stamps - result.awarded - bonusTotal)} />
        </div>
        <p className="mt-3 text-sm text-coffee-800/75">
          Neuer Stand: <strong>{result.stamps}</strong> / {result.required}
        </p>
        {result.new_rewards.length > 0 && (
          <div className="mt-5 rounded-2xl bg-gradient-to-br from-gold-400 to-latte-500 p-4 text-ink-950">
            <div className="text-xs font-bold tracking-[0.18em] uppercase">Prämie freigeschaltet</div>
            {result.new_rewards.map((r) => (
              <div key={r.id} className="font-display text-xl font-semibold">
                {r.title}
              </div>
            ))}
            <p className="mt-1 text-xs opacity-80">Kann sofort oder beim nächsten Besuch eingelöst werden (erneut scannen).</p>
          </div>
        )}
      </div>
      <Button variant="gold" size="lg" className="w-full" onClick={onNext}>
        Nächsten Kunden scannen
      </Button>
    </div>
  );
}
