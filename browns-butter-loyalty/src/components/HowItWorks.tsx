import { Cookie, Gift, ScanLine } from 'lucide-react';

const steps = (total: number) => [
  { icon: Cookie, title: 'Genießen', text: 'Hol dir einen Cookie im Store.' },
  { icon: ScanLine, title: 'Sammeln', text: 'Unser Team stempelt deine Karte.' },
  { icon: Gift, title: 'Belohnung', text: `${total} Stempel = 1 Cookie gratis.` },
];

export function HowItWorks({ totalStamps }: { totalStamps: number }) {
  return (
    <section aria-label="So funktioniert’s" className="animate-fade-up" style={{ animationDelay: '620ms' }}>
      <ul className="grid grid-cols-3 gap-2.5">
        {steps(totalStamps).map(({ icon: Icon, title, text }) => (
          <li key={title} className="glass-panel rounded-[20px] px-3 py-4 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-cocoa-800 text-cream-100 shadow-[0_6px_14px_-6px_rgba(43,26,16,0.6)]">
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-cocoa-800">{title}</p>
            <p className="mt-1 text-[11.5px] leading-snug text-cocoa-600/70">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
