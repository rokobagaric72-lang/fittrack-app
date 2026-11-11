import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

/** Gemeinsamer Rahmen für Login-/Registrierungsseiten */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  tone = "light",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col items-center px-5 pt-10 pb-8 sm:justify-center",
        dark ? "bg-espresso-900 text-cream-100" : "bg-[radial-gradient(100%_60%_at_50%_0%,#efe5d6_0%,#f7f1e8_60%)]",
      )}
    >
      <Link href="/" className="mb-10 animate-fade-up" aria-label="Zur Startseite">
        <Logo tone={dark ? "light" : "dark"} />
      </Link>
      <div className="w-full max-w-md animate-fade-up [animation-delay:80ms]">
        <h1 className="font-display text-4xl leading-tight font-semibold">{title}</h1>
        {subtitle && <p className={cn("mt-2 text-[0.95rem]", dark ? "text-cream-100/70" : "text-coffee-800/75")}>{subtitle}</p>}
        <div
          className={cn(
            "mt-7 rounded-[2rem] p-6 sm:p-7",
            dark ? "bg-cream-50 text-espresso-900 shadow-lift" : "bg-cream-50 shadow-soft ring-1 ring-sand-300/60",
          )}
        >
          {children}
        </div>
        {footer && <div className={cn("mt-6 text-center text-sm", dark ? "text-cream-100/70" : "text-coffee-800/75")}>{footer}</div>}
      </div>
    </main>
  );
}
