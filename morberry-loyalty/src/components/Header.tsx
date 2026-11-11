import { BrandLogo } from './BrandLogo';

export function Header() {
  return (
    <header className="flex flex-col items-center text-center">
      <div className="animate-fade-up" style={{ animationDelay: '0ms' }}>
        <BrandLogo />
      </div>

      <p
        className="mt-8 animate-fade-up text-[11px] font-semibold uppercase tracking-[0.3em] text-plum-500"
        style={{ animationDelay: '90ms' }}
      >
        Hey Açaí-Fan!
      </p>
      <h1
        className="mt-3 animate-fade-up font-display text-[40px] font-bold leading-[1.02] tracking-[-0.02em] text-plum-900 sm:text-[52px]"
        style={{ animationDelay: '160ms' }}
      >
        Deine Bowl-
        <br />
        <span className="italic text-plum-500">Prämien.</span>
      </h1>
      <p
        className="mt-4 max-w-[23rem] animate-fade-up text-[15px] leading-relaxed text-plum-600/80"
        style={{ animationDelay: '230ms' }}
      >
        Stempel sammeln. Echtes Açaí genießen.
      </p>
    </header>
  );
}
