import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Logo, BeanMark } from "@/components/ui/logo";
import { StaticCardPreview } from "@/components/card/static-card-preview";
import { CoffeeCup, GiftIcon } from "@/components/card/coffee-cup";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getSession } from "@/lib/auth";

async function loadPublic() {
  if (!isSupabaseConfigured()) return { required: 10, reward: "Heißgetränk nach Wahl gratis", promotions: [] as { id: string; title: string; description: string }[] };
  const supabase = await createClient();
  const { data: settings } = await supabase.from("settings").select("primary_reward_id, welcome_bonus_stamps").maybeSingle();
  const [{ data: reward }, { data: promotions }] = await Promise.all([
    settings?.primary_reward_id
      ? supabase.from("rewards").select("title, stamps_required").eq("id", settings.primary_reward_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("promotions").select("id, title, description, starts_at").lte("starts_at", new Date().toISOString()).limit(3),
  ]);
  return {
    required: reward?.stamps_required ?? 10,
    reward: reward?.title ?? "Heißgetränk nach Wahl gratis",
    promotions: promotions ?? [],
  };
}

export default async function LandingPage({ searchParams }: PageProps<"/">) {
  const [{ required, reward, promotions }, session, sp] = await Promise.all([loadPublic(), getSession(), searchParams]);

  return (
    <div className="overflow-x-hidden">
      {sp.geloescht === "1" && (
        <div className="bg-espresso-900 px-5 py-3 text-center text-sm text-cream-100">Ihr Konto und alle Daten wurden gelöscht. Auf Wiedersehen!</div>
      )}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          {session ? (
            <ButtonLink href="/karte" size="sm">Meine Karte</ButtonLink>
          ) : (
            <>
              <Link href="/anmelden" className="hidden px-3 text-sm font-semibold sm:inline">Anmelden</Link>
              <ButtonLink href="/registrieren" size="sm">Karte holen</ButtonLink>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-6 pb-20 lg:grid-cols-2 lg:pt-16">
        <div className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#e2d3bd_0%,transparent_65%)] lg:left-1/4" />
        <div className="animate-fade-up">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-cream-50 px-3.5 py-1.5 text-xs font-semibold text-coffee-800 ring-1 ring-sand-300">
            <span className="h-1.5 w-1.5 rounded-full bg-moss-600" /> Neu bei Mokkabaz · ohne App-Download
          </div>
          <h1 className="font-display text-[3.2rem] leading-[0.95] font-semibold tracking-tight text-espresso-900 sm:text-7xl">
            Jeder Besuch <em className="font-medium text-caramel-600">zählt.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-coffee-800/80">
            Die digitale Stempelkarte von Mokkabaz: QR-Code an der Kasse zeigen, Stempel sammeln – und nach{" "}
            <strong className="text-espresso-900">{required} Stempeln</strong> wartet Ihre Prämie:{" "}
            <strong className="text-espresso-900">{reward}</strong>.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={session ? "/karte" : "/registrieren"} size="lg">
              {session ? "Zu meiner Karte" : "Kostenlos Karte erstellen"}
            </ButtonLink>
            {!session && (
              <ButtonLink href="/anmelden" size="lg" variant="secondary">
                Anmelden
              </ButtonLink>
            )}
          </div>
          <p className="mt-4 text-sm text-coffee-800/60">Erster Stempel als Willkommensgeschenk · Keine Papierkarte mehr vergessen</p>
        </div>
        <div className="relative mx-auto w-full max-w-sm animate-fade-up [animation-delay:150ms] lg:max-w-md">
          <div className="absolute -inset-6 -z-10 rotate-6 rounded-[2.5rem] bg-moss-600/15" />
          <StaticCardPreview required={required} reward={reward} />
        </div>
      </section>

      {/* So funktioniert's */}
      <section className="bg-cream-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="text-[0.7rem] font-semibold tracking-[0.25em] text-caramel-600 uppercase">So einfach geht&apos;s</div>
          <h2 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">In drei Schritten zur Prämie</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { n: "01", t: "Karte erstellen", d: "Mit Name und E-Mail registrieren – in 30 Sekunden, kostenlos. Ganz ohne App Store." },
              { n: "02", t: "QR-Code zeigen", d: "Bei jedem Einkauf öffnen Sie Ihre Karte. Unser Team scannt den Code und stempelt für Sie." },
              { n: "03", t: "Prämie genießen", d: `Nach ${required} Stempeln wird Ihre Prämie automatisch freigeschaltet – einfach beim nächsten Besuch einlösen.` },
            ].map((s) => (
              <div key={s.n} className="rounded-[2rem] bg-cream-100 p-7 ring-1 ring-sand-300/60">
                <div className="font-display text-5xl font-semibold text-latte-500">{s.n}</div>
                <h3 className="mt-4 font-display text-2xl font-semibold">{s.t}</h3>
                <p className="mt-2 text-coffee-800/75">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vorteile */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-display text-4xl font-semibold sm:text-5xl">Mehr als eine Stempelkarte</h2>
            <p className="mt-4 text-lg text-coffee-800/75">Kleine Aufmerksamkeiten für unsere Stammgäste – automatisch und fair.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: <CoffeeCup className="h-6 w-6" />, t: "Stempel live", d: "Der Stempel erscheint sofort mit Animation auf Ihrem Handy." },
              { icon: <GiftIcon className="h-6 w-6" />, t: "Geburtstagsgruß", d: "Mit Geburtstag im Profil gibt es an Ihrem Ehrentag ein Geschenk." },
              { icon: <BeanMark className="h-6 w-6" />, t: "Bonus-Aktionen", d: "An Aktionstagen sammeln Sie Extra-Stempel." },
              { icon: <span className="text-lg">♥</span>, t: "Freunde einladen", d: "Empfehlen Sie uns weiter – Sie beide erhalten Bonusstempel." },
            ].map((f) => (
              <li key={f.t} className="rounded-3xl bg-cream-50 p-5 ring-1 ring-sand-300/60">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-espresso-900 text-gold-400">{f.icon}</div>
                <div className="mt-3 font-semibold">{f.t}</div>
                <p className="mt-1 text-sm text-coffee-800/70">{f.d}</p>
              </li>
            ))}
          </ul>
        </div>
        {promotions.length > 0 && (
          <div className="mt-12 rounded-[2rem] bg-moss-600 p-7 text-cream-100">
            <div className="text-[0.7rem] font-semibold tracking-[0.25em] text-cream-100/70 uppercase">Aktuelle Aktionen</div>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {promotions.map((p) => (
                <div key={p.id}>
                  <div className="font-display text-2xl font-semibold">{p.title}</div>
                  <p className="text-sm text-cream-100/80">{p.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Besuch */}
      <section className="bg-espresso-900 text-cream-100">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2">
          <div>
            <div className="text-[0.7rem] font-semibold tracking-[0.25em] text-gold-400 uppercase">Besuchen Sie uns</div>
            <h2 className="mt-2 font-display text-5xl font-semibold">Café Mokkabaz</h2>
            <p className="mt-4 text-cream-100/75">Frühstück, Kaffeespezialitäten und hausgemachte Kuchen im Herzen von Groß-Gerau.</p>
          </div>
          <div className="space-y-4 text-lg">
            <p>
              Darmstädter Str. 12<br />
              64521 Groß-Gerau
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="https://www.google.com/maps/search/?api=1&query=Mokkabaz+Darmst%C3%A4dter+Str.+12+64521+Gro%C3%9F-Gerau" variant="gold" target="_blank" rel="noopener noreferrer">
                Route & Öffnungszeiten
              </ButtonLink>
              <ButtonLink href={session ? "/karte" : "/registrieren"} variant="outline-light">
                Stempelkarte
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-coffee-800/70">
        <span>© {new Date().getFullYear()} Mokkabaz · Groß-Gerau</span>
        <nav className="flex gap-5">
          <Link href="/impressum" className="hover:underline">Impressum</Link>
          <Link href="/datenschutz" className="hover:underline">Datenschutz</Link>
          <Link href="/mitarbeiter/login" className="hover:underline">Team</Link>
        </nav>
      </footer>
    </div>
  );
}

// Benutzerbezogen – nie statisch vorrendern
export const dynamic = "force-dynamic";
