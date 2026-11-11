"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LoyaltyCard } from "@/components/card/loyalty-card";
import { GiftIcon } from "@/components/card/coffee-cup";
import { Button } from "@/components/ui/button";
import { Badge, Card, SectionTitle } from "@/components/ui/card";
import { QrSheet } from "./qr-sheet";
import { Celebration } from "./celebration";
import { InstallHint } from "@/components/pwa/install-hint";
import { AppleWalletButton } from "./apple-wallet-button";
import { firstName, formatDate } from "@/lib/format";
import { REWARD_SOURCE_LABEL } from "@/lib/messages";
import type { AppNotification, CustomerReward, LoyaltyCard as Card_, Promotion } from "@/lib/types";

export interface CardStatePayload {
  ok: boolean;
  blocked: boolean;
  card: Card_ | null;
  required: number;
  rewardTitle: string;
  rewards: CustomerReward[];
  notifications: AppNotification[];
  promotions: Promotion[];
  referral: { enabled: boolean; bonus: number };
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat("de-DE", { hour: "numeric", hour12: false, timeZone: "Europe/Berlin" }).format(new Date()));
  if (h < 11) return "Guten Morgen";
  if (h < 17) return "Schön, dass Sie da sind";
  return "Guten Abend";
}

export function CardDashboard({
  initial,
  name,
  referralCode,
  siteUrl,
  welcome,
  appleWallet,
}: {
  initial: CardStatePayload;
  name: string;
  referralCode: string;
  siteUrl: string;
  welcome?: boolean;
  appleWallet?: boolean;
}) {
  const [state, setState] = useState(initial);
  const [animateFrom, setAnimateFrom] = useState<number | null>(welcome ? 0 : null);
  const [qrOpen, setQrOpen] = useState(false);
  const [stampEvent, setStampEvent] = useState<{ added: number; key: number } | null>(null);
  const [celebrate, setCelebrate] = useState<CustomerReward | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const prev = useRef({ lifetime: initial.card?.lifetime_stamps ?? 0, stamps: initial.card?.stamps ?? 0, rewardIds: new Set(initial.rewards.map((r) => r.id)) });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/card/state", { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as CardStatePayload;
      if (!next.card) return;
      const p = prev.current;
      const added = next.card.lifetime_stamps - p.lifetime;
      const newReward = next.rewards.find((r) => !p.rewardIds.has(r.id));
      if (added > 0) {
        // Stempel neu: ab dem alten Stand animieren (bei voller Karte ab 0)
        setAnimateFrom(newReward || next.card.stamps < p.stamps ? 0 : p.stamps);
        setStampEvent({ added, key: Date.now() });
        if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
      }
      if (newReward) setCelebrate(newReward);
      if (added < 0 || (added === 0 && next.card.stamps !== p.stamps)) setAnimateFrom(null);
      prev.current = { lifetime: next.card.lifetime_stamps, stamps: next.card.stamps, rewardIds: new Set(next.rewards.map((r) => r.id)) };
      setState(next);
    } catch {
      /* offline – nächster Versuch folgt */
    }
  }, []);

  // Regelmäßig aktualisieren, solange die Seite sichtbar ist
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
      timer = setTimeout(tick, qrOpen ? 2500 : 8000);
    };
    timer = setTimeout(tick, qrOpen ? 1500 : 8000);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, qrOpen]);

  async function dismissNotifications(ids: string[]) {
    setState((s) => ({ ...s, notifications: s.notifications.filter((n) => !ids.includes(n.id)) }));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    }).catch(() => undefined);
  }

  async function shareReferral() {
    const url = `${siteUrl}/registrieren?ref=${referralCode}`;
    const text = `Hol dir die digitale Stempelkarte von Mokkabaz in Groß-Gerau! Mit meinem Code ${referralCode} bekommen wir beide Bonusstempel.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Mokkabaz Stempelkarte", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setToast("Einladungslink kopiert");
    } catch {
      /* abgebrochen */
    }
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const card = state.card;
  if (!card) {
    return (
      <Card className="mt-6 text-center">
        <p className="font-display text-xl">Ihre Karte wird vorbereitet …</p>
        <p className="mt-2 text-sm text-coffee-800/70">Bitte laden Sie die Seite in einem Moment neu.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="animate-fade-up">
        <p className="text-sm text-coffee-800/70">{greeting()},</p>
        <h1 className="font-display text-4xl leading-tight font-semibold">{firstName(name)}</h1>
      </div>

      {state.notifications.length > 0 && (
        <div className="space-y-2">
          {state.notifications.slice(0, 2).map((n) => (
            <div key={n.id} className="flex animate-fade-up items-start gap-3 rounded-2xl bg-white/70 p-4 shadow-soft ring-1 ring-sand-300/60">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-400/25 text-caramel-700">
                <GiftIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{n.title}</div>
                <div className="text-sm text-coffee-800/75">{n.body}</div>
              </div>
              <button
                onClick={() => dismissNotifications([n.id])}
                className="-m-1 rounded-full p-1 text-coffee-800/50 hover:text-espresso-900"
                aria-label="Hinweis schließen"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="animate-fade-up [animation-delay:80ms]">
        <LoyaltyCard
          name={name || "Gast"}
          stamps={card.stamps}
          required={state.required}
          rewardTitle={state.rewardTitle}
          shortCode={card.short_code}
          animateFrom={animateFrom}
          blocked={state.blocked}
        />
        <Button
          size="lg"
          className="mt-5 h-16 w-full text-[1.05rem]"
          onClick={() => setQrOpen(true)}
          disabled={state.blocked}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4" strokeLinecap="round" />
          </svg>
          QR-Code zum Stempeln zeigen
        </Button>
        <p className="mt-2 text-center text-xs text-coffee-800/60">
          Zeigen Sie den Code an der Kasse – unser Team stempelt für Sie.
        </p>
        {appleWallet && !state.blocked && <AppleWalletButton />}
      </div>

      {state.rewards.length > 0 && (
        <section className="animate-fade-up">
          <SectionTitle eyebrow="Bereit zum Einlösen" title="Ihre Prämien" />
          <div className="space-y-3">
            {state.rewards.map((r) => (
              <div
                key={r.id}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-gold-400 via-[#e6c793] to-latte-500 p-5 text-ink-950 shadow-lift"
              >
                <div className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                <div className="relative flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-espresso-900 text-gold-400">
                    <GiftIcon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[0.65rem] font-bold tracking-[0.2em] uppercase opacity-70">
                      {REWARD_SOURCE_LABEL[r.source] ?? "Prämie"}
                    </div>
                    <div className="font-display text-xl leading-tight font-bold">{r.title}</div>
                    {r.description && <p className="mt-1 text-sm opacity-80">{r.description}</p>}
                    <p className="mt-2 text-xs font-semibold opacity-75">
                      Einfach QR-Code zeigen{r.expires_at ? ` · gültig bis ${formatDate(r.expires_at)}` : ""}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {state.promotions.length > 0 && (
        <section className="animate-fade-up">
          <SectionTitle eyebrow="Aktuell" title="Aktionen" />
          <div className="space-y-3">
            {state.promotions.map((p) => (
              <Card key={p.id} className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-moss-600/15 font-display text-lg font-bold text-moss-600">
                  +{p.bonus_stamps}
                </div>
                <div>
                  <div className="font-semibold">{p.title}</div>
                  <p className="text-sm text-coffee-800/75">{p.description}</p>
                  <p className="mt-1 text-xs text-coffee-800/55">bis {formatDate(p.ends_at)}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {state.referral.enabled && state.referral.bonus > 0 && (
        <section className="animate-fade-up">
          <Card className="bg-espresso-900 text-cream-100 ring-0">
            <div className="text-[0.68rem] font-semibold tracking-[0.22em] text-gold-400 uppercase">Freunde einladen</div>
            <h3 className="mt-1 font-display text-2xl font-semibold">Teilen lohnt sich</h3>
            <p className="mt-2 text-sm text-cream-100/75">
              Für jede Freundin und jeden Freund, die sich mit Ihrem Code registrieren, erhalten Sie beide beim ersten
              Besuch <strong className="text-gold-400">{state.referral.bonus} Bonusstempel</strong>.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <code className="rounded-xl bg-cream-100/10 px-3 py-2 font-mono text-sm tracking-widest">{referralCode}</code>
              <Button variant="gold" size="sm" onClick={shareReferral}>
                Einladen
              </Button>
            </div>
          </Card>
        </section>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-coffee-800/70">
          Insgesamt gesammelt: <strong className="text-espresso-900">{card.lifetime_stamps}</strong> Stempel ·{" "}
          {card.rewards_earned} {card.rewards_earned === 1 ? "Prämie" : "Prämien"}
        </span>
        <Link href="/profil#historie" className="font-semibold underline-offset-4 hover:underline">
          Historie
        </Link>
      </div>

      <InstallHint />

      {qrOpen && (
      <QrSheet
        open
        onClose={() => setQrOpen(false)}
        stampEvent={stampEvent}
        stamps={card.stamps}
        required={state.required}
        rewardsAvailable={state.rewards.length}
      />
      )}
      {celebrate && !qrOpen && <Celebration reward={celebrate} onClose={() => setCelebrate(null)} />}
      {toast && (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="animate-pop rounded-full bg-espresso-900 px-5 py-3 text-sm font-semibold text-cream-100 shadow-lift">{toast}</div>
        </div>
      )}
      {stampEvent && !qrOpen && (
        <StampToast key={stampEvent.key} added={stampEvent.added} />
      )}
    </div>
  );
}

function StampToast({ added }: { added: number }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 3200);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 top-20 z-50 flex justify-center px-4" role="status">
      <div className="flex animate-pop items-center gap-2 rounded-full bg-gold-400 px-5 py-3 font-semibold text-ink-950 shadow-lift">
        <Badge tone="dark">+{added}</Badge> {added === 1 ? "Neuer Stempel!" : "Neue Stempel!"}
      </div>
    </div>
  );
}
