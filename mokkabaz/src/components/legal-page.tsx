import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 font-display text-5xl font-semibold">{title}</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-coffee-800 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-espresso-900 [&_li]:ml-5 [&_li]:list-disc [&_mark]:rounded [&_mark]:bg-gold-400/40 [&_mark]:px-1">
        {children}
      </div>
    </div>
  );
}
