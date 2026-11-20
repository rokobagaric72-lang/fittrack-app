import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full bg-[#0a84ff]/12 blur-[120px]" />
        <div className="absolute top-1/3 -left-40 size-[28rem] rounded-full bg-[#af52de]/10 blur-[110px]" />
        <div className="absolute -right-32 bottom-0 size-[30rem] rounded-full bg-[#5ac8fa]/14 blur-[110px]" />
      </div>
      <Link href="/" className="appear mb-8" aria-label="Zur Startseite">
        <LogoMark className="size-14 drop-shadow-[0_10px_24px_rgba(0,113,227,0.35)]" />
      </Link>
      <main className="appear appear-delay-1 w-full max-w-[420px] rounded-[32px] bg-white/80 p-8 shadow-float ring-1 ring-black/[0.04] backdrop-blur-2xl sm:p-10">
        {children}
      </main>
      <p className="appear appear-delay-2 mt-8 text-[13px] text-muted-foreground">
        Gemacht für Sanitär, Heizung und Klima ·{" "}
        <Link href="/datenschutz" className="hover:text-foreground hover:underline">Datenschutz</Link>
      </p>
    </div>
  );
}
