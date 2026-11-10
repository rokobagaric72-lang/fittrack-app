import { ScanLine, ShoppingBag, Stamp } from 'lucide-react';

const steps = [
  { icon: ShoppingBag, title: 'Bowl bestellen', text: 'In jedem MA’LOA Store.' },
  { icon: ScanLine, title: 'Karte zeigen', text: 'An der Kasse scannen.' },
  { icon: Stamp, title: 'Stempel erhalten', text: 'Wird automatisch gutgeschrieben.' },
] as const;

export function HowItWorks() {
  return (
    <section
      aria-label="So funktioniert’s"
      className="glass-subtle animate-rise rounded-[1.5rem] p-2"
      style={{ ['--delay' as string]: '540ms' }}
    >
      <ol className="grid grid-cols-3 gap-1">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col items-center rounded-2xl px-1.5 py-3 text-center">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15">
              <Icon className="h-4 w-4 text-foam" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="mt-2 text-[0.75rem] font-semibold text-sand/90">{title}</span>
            <span className="mt-0.5 text-[0.68rem] leading-snug text-sand/50">{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
