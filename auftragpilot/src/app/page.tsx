import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bell, Bot, CalendarCheck2, Check, ClipboardList, PhoneCall, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { PLANS, PLAN_IDS } from "@/config/plans";
import { isSupabaseConfigured } from "@/lib/env";
import { getSessionUser } from "@/server/auth/context";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: PhoneCall, title: "Anrufmanagement", text: "Alle Anrufe mit Status, Zusammenfassung und verknüpftem Lead – auch verpasste." },
  { icon: ClipboardList, title: "Leads & CRM", text: "Anfragen mit Dringlichkeit, Gewerk und Verantwortlichen – als Tabelle oder Kanban." },
  { icon: CalendarCheck2, title: "Termine & Rückrufe", text: "Fälligkeiten im Blick, Termine erst nach Kundenbestätigung als gebucht." },
  { icon: Bot, title: "KI-Unterstützung", text: "Strukturierte Extraktion aus Gesprächsnotizen – unsichere Angaben werden markiert." },
  { icon: Bell, title: "Benachrichtigungen", text: "Dringende Anfragen und fällige Rückrufe sofort sehen." },
  { icon: ShieldCheck, title: "Datenschutz", text: "Mandantentrennung per Row Level Security, Datenexport und Löschkonzept." },
];

export default async function HomePage() {
  if (isSupabaseConfigured() && (await getSessionUser())) redirect("/dashboard");
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Anmelden</Link>
          </Button>
          <Button asChild>
            <Link href="/registrieren">Registrieren</Link>
          </Button>
        </nav>
      </header>
      <main>
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-20 sm:px-6 sm:pt-20">
          <p className="mb-4 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
            Für Sanitär-, Heizungs- und Klimabetriebe
          </p>
          <h1 className="max-w-3xl text-4xl leading-[1.1] font-semibold sm:text-5xl">
            Jede Kundenanfrage erfasst. Jeder Rückruf erledigt.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
            AuftragPilot AI organisiert Anrufe, Leads, Rückrufe, Termine und Angebote Ihres Betriebs – damit Sie sich
            auf die Arbeit beim Kunden konzentrieren können.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/registrieren">
                Kostenlos testen <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">Zum Login</Link>
            </Button>
          </div>
        </section>
        <section className="border-y bg-card">
          <div className="mx-auto grid max-w-6xl gap-px px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="p-5">
                <Icon className="mb-3 size-5 text-brand-accent" />
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold">Preise</h2>
          <p className="mt-1 text-sm text-muted-foreground">Monatlich kündbar. Alle Preise netto zzgl. USt.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PLAN_IDS.map((id) => {
              const plan = PLANS[id];
              return (
                <div
                  key={id}
                  className={cn("rounded-xl border bg-card p-6", plan.highlighted && "border-primary ring-1 ring-primary")}
                >
                  <h3 className="font-semibold">{plan.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                  <p className="mt-4 text-3xl font-semibold tabular">
                    {plan.priceMonthlyEur} € <span className="text-sm font-normal text-muted-foreground">/ Monat</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-2">
                        <Check className="mt-0.5 size-4 text-success" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} AuftragPilot AI ·{" "}
        <Link href="/datenschutz" className="hover:underline">
          Datenschutz
        </Link>
      </footer>
    </div>
  );
}
