import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Bot, CalendarCheck2, Check, ChevronRight, ClipboardList, Phone, PhoneCall, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { PLANS, PLAN_IDS } from "@/config/plans";
import { isSupabaseConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";
import { getSessionUser } from "@/server/auth/context";

const FEATURES = [
  { icon: Phone, tile: "bg-ios-green", title: "Kein Anruf geht verloren.", text: "Jeder Anruf mit Status, Zusammenfassung und Kunde – auch die verpassten." },
  { icon: ClipboardList, tile: "bg-ios-orange", title: "Leads, die man gern bearbeitet.", text: "Dringlichkeit, Gewerk und Zuständigkeit auf einen Blick. Als Liste oder Board." },
  { icon: CalendarCheck2, tile: "bg-ios-red", title: "Termine mit gutem Gefühl.", text: "Gebucht ist erst, was der Kunde bestätigt hat. Erinnerungen kommen von allein." },
  { icon: Bot, tile: "bg-ios-purple", title: "KI, die mitdenkt.", text: "Name, Adresse und Anliegen aus dem Gespräch – unsichere Angaben klar markiert." },
  { icon: Bell, tile: "bg-ios-pink", title: "Notfälle sofort sehen.", text: "Rohrbruch oder Gasgeruch? Ihr Team weiß es, bevor der Kaffee kalt ist." },
  { icon: ShieldCheck, tile: "bg-ios-blue", title: "Ihre Daten bleiben Ihre.", text: "Strikte Mandantentrennung, Datenexport und klare Löschfristen." },
];

/** Stilisierte Produktvorschau (reines HTML, keine Kundendaten). */
function ProductPreview() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl">
      <div aria-hidden className="absolute inset-x-10 -top-10 -bottom-10 rounded-full bg-gradient-to-r from-[#5ac8fa]/30 via-[#0a84ff]/25 to-[#af52de]/30 blur-3xl" />
      <div className="relative overflow-hidden rounded-[28px] bg-white/80 p-3 shadow-float ring-1 ring-black/[0.06] backdrop-blur-xl">
        <div className="flex items-center gap-1.5 px-3 pt-1 pb-3" aria-hidden>
          <span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="grid gap-3 rounded-[20px] bg-[#f5f5f7] p-5 text-left sm:grid-cols-4" aria-label="Beispielansicht der Übersicht">
          <div className="sm:col-span-4">
            <p className="text-[13px] font-semibold text-muted-foreground">Dienstag, 14. Mai</p>
            <p className="text-[28px] font-bold tracking-[-0.03em]">Guten Morgen, Maria.</p>
            <p className="text-[15px] text-muted-foreground">2 Rückrufe stehen an. Alles im Griff.</p>
          </div>
          {[
            { icon: Phone, tile: "bg-ios-green", label: "Anrufe heute", value: "12" },
            { icon: Users, tile: "bg-ios-orange", label: "Neue Leads", value: "5" },
            { icon: PhoneCall, tile: "bg-ios-teal", label: "Rückrufe", value: "2" },
            { icon: CalendarCheck2, tile: "bg-ios-red", label: "Termine", value: "4" },
          ].map(({ icon: Icon, tile, label, value }) => (
            <div key={label} className="rounded-2xl bg-white p-4 shadow-card">
              <span className={cn("inline-flex size-8 items-center justify-center rounded-[9px] text-white", tile)}><Icon className="size-4" /></span>
              <p className="mt-3 text-[13px] text-muted-foreground">{label}</p>
              <p className="text-[30px] leading-none font-semibold tracking-[-0.04em]">{value}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-center text-[12px] text-muted-foreground">Beispieldarstellung</p>
    </div>
  );
}

export default async function HomePage() {
  if (isSupabaseConfigured() && (await getSessionUser())) redirect("/dashboard");
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <header className="glass sticky top-0 z-40 border-b border-black/[0.06]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" asChild><Link href="/login">Anmelden</Link></Button>
            <Button size="sm" asChild><Link href="/registrieren">Kostenlos starten</Link></Button>
          </nav>
        </div>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-4 pt-20 pb-24 text-center sm:px-6 sm:pt-28">
          <p className="appear text-[17px] font-semibold text-[#bf5af2]">Für Sanitär, Heizung und Klima</p>
          <h1 className="appear appear-delay-1 mx-auto mt-3 max-w-4xl text-[48px] leading-[1.03] font-bold tracking-[-0.045em] text-balance sm:text-[80px]">
            <span className="text-gradient">Jede Anfrage.</span> Jeder Rückruf. Im Griff.
          </h1>
          <p className="appear appear-delay-2 mx-auto mt-6 max-w-2xl text-[19px] leading-relaxed text-muted-foreground text-balance sm:text-[21px]">
            AuftragPilot ist das ruhige Büro, das Ihr Betrieb verdient. Anrufe, Leads, Termine und Angebote – übersichtlich,
            freundlich, und immer einen Schritt voraus.
          </p>
          <div className="appear appear-delay-3 mt-9 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild><Link href="/registrieren">Kostenlos starten</Link></Button>
            <Button size="lg" variant="ghost" className="text-primary hover:bg-primary/[0.06]" asChild>
              <Link href="/login">Anmelden <ChevronRight /></Link>
            </Button>
          </div>
          <div className="appear appear-delay-4"><ProductPreview /></div>
        </section>

        <section className="bg-white py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="mx-auto max-w-3xl text-center text-[36px] leading-tight font-bold tracking-[-0.035em] text-balance sm:text-[48px]">
              Alles, was Ihr Büro braucht. <span className="text-muted-foreground">Nichts, was stört.</span>
            </h2>
            <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, tile, title, text }) => (
                <div key={title} className="rounded-3xl bg-[#f5f5f7] p-7 transition-transform duration-300 hover:-translate-y-1">
                  <span className={cn("inline-flex size-12 items-center justify-center rounded-[14px] text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]", tile)}>
                    <Icon className="size-6" strokeWidth={2} />
                  </span>
                  <h3 className="mt-5 text-[21px] leading-snug font-semibold tracking-[-0.02em]">{title}</h3>
                  <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <h2 className="text-center text-[36px] font-bold tracking-[-0.035em] sm:text-[48px]">Ein Preis, der passt.</h2>
          <p className="mt-3 text-center text-[19px] text-muted-foreground">Monatlich kündbar. Alle Preise netto zzgl. USt.</p>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {PLAN_IDS.map((id) => {
              const plan = PLANS[id];
              return (
                <div key={id} className={cn("relative flex flex-col rounded-[28px] bg-card p-8 shadow-card", plan.highlighted && "ring-2 ring-primary")}>
                  {plan.highlighted && (
                    <span className="absolute -top-3 left-8 rounded-full bg-primary px-3 py-1 text-[12px] font-semibold text-white">Beliebt</span>
                  )}
                  <h3 className="text-[24px] font-semibold tracking-[-0.02em]">{plan.name}</h3>
                  <p className="mt-1 text-[15px] text-muted-foreground">{plan.description}</p>
                  <p className="mt-6 text-[48px] leading-none font-semibold tracking-[-0.04em] tabular">
                    {plan.priceMonthlyEur} €<span className="text-[17px] font-normal tracking-normal text-muted-foreground"> / Monat</span>
                  </p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-[15px]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-ios-green" strokeWidth={2.6} /> {f}</li>
                    ))}
                  </ul>
                  <Button className="mt-8 w-full" variant={plan.highlighted ? "default" : "secondary"} asChild>
                    <Link href="/registrieren">Testphase starten</Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <footer className="border-t border-black/[0.06] py-8 text-center text-[13px] text-muted-foreground">
        © {new Date().getFullYear()} AuftragPilot ·{" "}
        <Link href="/datenschutz" className="hover:text-foreground hover:underline">Datenschutz</Link>
      </footer>
    </div>
  );
}
