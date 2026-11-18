import Link from "next/link";
import { CalendarClock, PhoneIncoming, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const POINTS = [
  { icon: PhoneIncoming, text: "Keine Anfrage geht mehr verloren – Anrufe, Leads und Rückrufe an einem Ort." },
  { icon: CalendarClock, text: "Rückrufe, Termine und Angebote mit klaren Fälligkeiten nachverfolgen." },
  { icon: ShieldCheck, text: "Datensparsam und mandantengetrennt – gehostet nach Ihren Vorgaben." },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-40 size-[28rem] rounded-full bg-[oklch(0.6_0.1_195)]/15 blur-3xl"
        />
        <Link href="/" className="relative">
          <Logo inverted />
        </Link>
        <div className="relative max-w-md space-y-8">
          <h2 className="text-3xl leading-tight font-semibold text-white">
            Ihr digitaler Büroassistent für Sanitär, Heizung und Klima.
          </h2>
          <ul className="space-y-5">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm leading-relaxed text-sidebar-muted">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-white/8 text-[oklch(0.82_0.08_195)]">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-sidebar-muted">
          © {new Date().getFullYear()} AuftragPilot AI ·{" "}
          <Link href="/datenschutz" className="underline-offset-4 hover:underline">
            Datenschutz
          </Link>
        </p>
      </aside>
      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
