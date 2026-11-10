import { BrandLogo } from './BrandLogo';

export function Header() {
  return (
    <header className="flex flex-col items-center text-center">
      <div className="animate-fade-up" style={{ animationDelay: '0ms' }}>
        <BrandLogo />
      </div>

      <p
        className="mt-9 animate-fade-up text-[11px] font-semibold uppercase tracking-[0.3em] text-cocoa-500"
        style={{ animationDelay: '90ms' }}
      >
        Hey Cookie-Fan!
      </p>
      <h1
        className="mt-3 animate-fade-up font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.02em] text-cocoa-900 sm:text-[52px]"
        style={{ animationDelay: '160ms' }}
      >
        Deine Cookie-
        <br />
        Prämien<span className="text-[#a26a37]">.</span>
      </h1>
      <p
        className="mt-4 max-w-[23rem] animate-fade-up text-[15px] leading-relaxed text-cocoa-600/80"
        style={{ animationDelay: '230ms' }}
      >
        Stempel sammeln. Süße Belohnungen genießen.
      </p>
    </header>
  );
}
