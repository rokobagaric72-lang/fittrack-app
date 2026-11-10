import { BrandLogo } from './BrandLogo';

export function Header() {
  return (
    <header className="animate-rise" style={{ ['--delay' as string]: '40ms' }}>
      <BrandLogo width={9.5} />
      <p className="mt-9 text-[0.72rem] font-semibold uppercase tracking-[0.34em] text-foam">Aloha!</p>
      <h1 className="text-balance mt-2.5 text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.025em] text-sand sm:text-[2.6rem] lg:text-[3.2rem]">
        Deine Rewards.
        <br />
        <span className="bg-gradient-to-r from-foam via-[#d7efe4] to-sand bg-clip-text text-transparent">Dein Island-Vibe.</span>
      </h1>
    </header>
  );
}
