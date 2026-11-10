import type { CSSProperties, ReactNode } from 'react';
import { Gift, ScanLine, ShoppingBag, Stamp } from 'lucide-react';
import { AmbientBackground } from '../components/AmbientBackground';
import { BrandLogo, BrandMonogram } from '../components/BrandLogo';
import { MaloaStamp } from '../components/MaloaStamp';
import { PokeBowlArt } from '../components/PokeBowlArt';

/**
 * MA’LOA Stempelkarte – Werbevideo (9:16, ca. 26 s).
 *
 * Hinweis: Das Auffüllen der Stempel ist hier reine Inszenierung.
 * In der echten App vergibt ausschließlich der Server Stempel.
 */

export const PROMO_DURATION = 26; // Sekunden

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Baut einen CSS-`animation`-Eintrag mit absoluter Startzeit (Sekunden). */
function a(name: string, duration: number, start: number, opts: { fill?: string; ease?: string; iter?: string } = {}) {
  return `${name} ${duration}s ${opts.ease ?? EASE} ${start}s ${opts.iter ?? '1'} ${opts.fill ?? 'both'}`;
}

function anim(...entries: string[]): CSSProperties {
  return { animation: entries.join(', ') };
}

/** Zeitpunkte, zu denen die Stempel 2 … 9 gesetzt werden. */
const STAMP_TIMES: Record<number, number> = { 1: 0 };
for (let i = 2; i <= 9; i++) STAMP_TIMES[i] = 7.0 + (i - 2) * 0.5;
const LAST_STAMP = 9;

/** Keyframes für den Fortschrittsbalken passend zu den Stempelzeiten. */
function progressKeyframes(start: number, end: number) {
  const span = end - start;
  const pct = (t: number) => (((t - start) / span) * 100).toFixed(2);
  const frames = [`0% { width: 10%; }`];
  for (let i = 2; i <= LAST_STAMP; i++) {
    const t = STAMP_TIMES[i];
    frames.push(`${pct(t)}% { width: ${(i - 1) * 10}%; }`);
    frames.push(`${pct(Math.min(t + 0.35, end))}% { width: ${i * 10}%; }`);
  }
  frames.push(`100% { width: ${LAST_STAMP * 10}%; }`);
  return `@keyframes p-progress { ${frames.join(' ')} }`;
}

const PROGRESS_START = 6.5;
const PROGRESS_END = 11.2;

const CARD_IN = 5.0;
const CARD_OUT = 13.3;

function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-[13px] font-semibold uppercase tracking-[0.34em] ${className}`}>{children}</p>;
}

/* ------------------------------------------------------------------ */
/* Szene 1 – Logo-Intro                                               */
/* ------------------------------------------------------------------ */
function SceneIntro() {
  return (
    <div className="scene grid place-items-center" style={anim(a('p-fade-out-up', 0.6, 2.9, { fill: 'forwards' }))}>
      <div className="flex flex-col items-center">
        <div className="relative" style={anim(a('p-scale-in', 1.2, 0.2))}>
          <div
            className="absolute -inset-10 rounded-full bg-foam/25 blur-3xl"
            style={anim(a('p-fade-in', 1.4, 0.3))}
            aria-hidden="true"
          />
          <BrandMonogram className="relative h-32 w-32 drop-shadow-[0_18px_40px_rgba(0,0,0,0.5)]" />
        </div>
        <div className="mt-10" style={anim(a('p-fade-up', 1.1, 1.0))}>
          <BrandLogo width={17} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Szene 2+3 – Headline & Stempelkarte                                */
/* ------------------------------------------------------------------ */
function Slot({ position }: { position: number }) {
  const t = STAMP_TIMES[position];
  const isReward = position === 10;

  if (isReward) {
    return (
      <div className="relative">
        <div className="slot slot-empty slot-reward" style={anim(a('p-gold-pulse', 1.4, 11.0, { iter: 'infinite', ease: 'ease-in-out', fill: 'none' }))}>
          <Gift className="h-[38%] w-[38%] text-gold" strokeWidth={1.6} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* leeres Glasfeld */}
      <div className="slot slot-empty">
        <span className="tabular text-[17px] font-medium text-sand/45">{position}</span>
      </div>
      {/* gefülltes Feld legt sich darüber */}
      <div
        className="slot slot-filled absolute inset-0"
        style={position === 1 ? undefined : anim(a('p-slot-fill', 0.25, t, { ease: 'ease-out' }))}
      >
        <span className="absolute -inset-1 rounded-full bg-foam/25 blur-md" aria-hidden="true" />
        <span className="relative z-[1] grid h-full w-full place-items-center" style={position === 1 ? undefined : anim(a('p-press', 0.55, t))}>
          <MaloaStamp number={position} animate={false} />
        </span>
      </div>
      {position !== 1 && (
        <span
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-foam/70"
          style={anim(a('p-ring', 0.7, t + 0.12, { ease: 'ease-out' }))}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function Counter() {
  const numbers = Array.from({ length: LAST_STAMP }, (_, i) => i + 1);
  return (
    <span className="relative inline-block h-[40px] w-[28px] align-bottom">
      {numbers.map((n) => {
        const entries: string[] = [];
        if (n > 1) entries.push(a('p-fade-up', 0.3, STAMP_TIMES[n]));
        if (n < LAST_STAMP) entries.push(a('p-fade-out-up', 0.25, STAMP_TIMES[n + 1], { fill: 'forwards' }));
        return (
          <span key={n} className="absolute inset-0 text-right" style={entries.length ? anim(...entries) : undefined}>
            {n}
          </span>
        );
      })}
    </span>
  );
}

function Percent() {
  const numbers = Array.from({ length: LAST_STAMP }, (_, i) => i + 1);
  return (
    <span className="relative inline-block h-[20px] w-[48px] text-center">
      {numbers.map((n) => {
        const entries: string[] = [];
        if (n > 1) entries.push(a('p-fade-in', 0.25, STAMP_TIMES[n]));
        if (n < LAST_STAMP) entries.push(a('p-fade-out', 0.2, STAMP_TIMES[n + 1], { fill: 'forwards' }));
        return (
          <span key={n} className="absolute inset-0" style={entries.length ? anim(...entries) : undefined}>
            {n * 10} %
          </span>
        );
      })}
    </span>
  );
}

function SceneCard() {
  return (
    <>
      {/* Headline */}
      <div className="scene px-10 pt-[92px]" style={anim(a('p-fade-out-up', 0.6, CARD_OUT, { fill: 'forwards' }))}>
        <Eyebrow className="text-foam">
          <span className="inline-block" style={anim(a('p-fade-up', 0.8, 3.3))}>Aloha!</span>
        </Eyebrow>
        <h1 className="mt-3 text-[46px] font-semibold leading-[1.06] tracking-[-0.03em] text-sand">
          <span className="block" style={anim(a('p-fade-up', 0.9, 3.55))}>
            Deine Rewards.
          </span>
          <span className="block" style={anim(a('p-fade-up', 0.9, 3.95))}>
            <span className="bg-gradient-to-r from-foam via-[#e3eeea] to-sand bg-clip-text text-transparent">Dein Island-Vibe.</span>
          </span>
        </h1>
      </div>

      {/* Karte */}
      <div className="scene px-9 pt-[330px]" style={{ perspective: '1200px', ...anim(a('p-fade-out', 0.6, CARD_OUT, { fill: 'forwards' })) }}>
        <div style={anim(a('p-card-rise', 1.2, CARD_IN))}>
          <div className="glass relative overflow-hidden rounded-[34px] p-7">
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[34px]" aria-hidden="true">
              <div className="absolute -left-16 -top-24 h-64 w-64 rounded-full bg-foam/20 blur-3xl" />
              <div className="absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-lagoon-500/25 blur-3xl" />
              <div
                className="absolute -top-[40%] left-0 h-[180%] w-[40%] bg-gradient-to-r from-transparent via-white/15 to-transparent"
                style={anim(a('p-sheen', 1.8, 6.0, { ease: 'ease-in-out' }), a('p-sheen', 1.8, 11.6, { ease: 'ease-in-out' }))}
              />
              <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            </div>

            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BrandMonogram className="h-10 w-10" />
                  <BrandLogo width={5.4} showSubline={false} />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-sand/60">Stempelkarte</p>
              </div>

              <div className="mt-8 grid grid-cols-5 gap-x-[14px] gap-y-[16px]">
                {Array.from({ length: 10 }, (_, i) => (
                  <Slot key={i} position={i + 1} />
                ))}
              </div>

              <div className="mt-8 h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-sand/55">Fortschritt</p>
                  <p className="tabular mt-1 text-[34px] font-semibold leading-[40px] tracking-tight text-sand">
                    <Counter />
                    <span className="text-sand/40"> / 10</span>
                  </p>
                </div>
                <p className="tabular rounded-full bg-white/10 px-3 py-1.5 text-[14px] font-semibold text-foam ring-1 ring-inset ring-white/10">
                  <Percent />
                </p>
              </div>

              <div className="relative mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-foam/80 to-sand shadow-[0_0_14px_rgba(207,228,223,0.6)]"
                  style={{ width: '10%', ...anim(a('p-progress', PROGRESS_END - PROGRESS_START, PROGRESS_START, { ease: 'linear' })) }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Captions */}
      <div className="scene px-10" style={anim(a('p-fade-out', 0.5, CARD_OUT, { fill: 'forwards' }))}>
        <p
          className="absolute inset-x-10 top-[838px] text-center text-[24px] font-semibold tracking-tight text-sand"
          style={anim(a('p-fade-up', 0.6, 6.5), a('p-fade-out-up', 0.4, 10.8, { fill: 'forwards' }))}
        >
          Jede Bowl. Ein Stempel.
        </p>
        <p
          className="absolute inset-x-10 top-[838px] text-center text-[24px] font-semibold tracking-tight text-sand"
          style={anim(a('p-fade-up', 0.6, 11.1))}
        >
          Noch <span className="text-gold">1 Bowl</span> bis zum Reward!
        </p>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Szene 4 – Reward                                                    */
/* ------------------------------------------------------------------ */
const SPARKLES = [
  { x: 120, y: 250, dx: '-40px', dy: '-60px', t: 14.6 },
  { x: 420, y: 230, dx: '50px', dy: '-50px', t: 14.8 },
  { x: 400, y: 470, dx: '60px', dy: '40px', t: 15.0 },
  { x: 130, y: 460, dx: '-50px', dy: '50px', t: 15.2 },
  { x: 270, y: 170, dx: '0px', dy: '-70px', t: 15.4 },
  { x: 200, y: 520, dx: '-20px', dy: '60px', t: 15.7 },
];

function SceneReward() {
  const start = 13.8;
  return (
    <div className="scene" style={anim(a('p-fade-in', 0.01, start), a('p-fade-out', 0.6, 18.0, { fill: 'forwards' }))}>
      <div
        className="absolute left-1/2 top-[350px] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/30 blur-[90px]"
        style={anim(a('p-fade-in', 1.2, start + 0.1))}
        aria-hidden="true"
      />
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="p-sparkle"
          style={{
            left: s.x,
            top: s.y,
            ['--dx' as string]: s.dx,
            ['--dy' as string]: s.dy,
            ...anim(a('p-sparkle', 1.6, s.t, { ease: 'ease-out' })),
          }}
          aria-hidden="true"
        />
      ))}

      <div className="absolute left-1/2 top-[350px] -translate-x-1/2 -translate-y-1/2">
        <div style={anim(a('p-scale-in', 1.1, start + 0.2))}>
          <div className="relative grid h-[250px] w-[250px] place-items-center rounded-full bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_40px_80px_-20px_rgba(0,0,0,0.7)] ring-1 ring-inset ring-white/25">
            <div style={anim(a('p-spin', 40, start, { ease: 'linear', iter: 'infinite', fill: 'none' }))}>
              <PokeBowlArt className="h-[214px] w-[214px] drop-shadow-[0_14px_20px_rgba(0,0,0,0.4)]" />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-10 top-[540px] text-center">
        <div style={anim(a('p-fade-up', 0.8, start + 0.8))}>
          <Eyebrow className="text-gold">Dein Reward</Eyebrow>
        </div>
        <h2 className="mt-4 text-[46px] font-semibold leading-[1.06] tracking-[-0.03em] text-sand">
          <span className="block" style={anim(a('p-fade-up', 0.9, start + 1.05))}>
            Deine 10. Bowl
          </span>
          <span className="block" style={anim(a('p-fade-up', 0.9, start + 1.35))}>
            geht auf uns!
          </span>
        </h2>
        <p className="mt-5 text-[19px] leading-relaxed text-sand/65" style={anim(a('p-fade-up', 0.9, start + 1.9))}>
          Hol dir deine Lieblings-Bowl
          <br />
          als Belohnung.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Szene 5 – So einfach geht’s                                         */
/* ------------------------------------------------------------------ */
const STEPS = [
  { icon: ShoppingBag, title: 'Bowl bestellen', text: 'In jedem MA’LOA Store' },
  { icon: ScanLine, title: 'Karte zeigen', text: 'Kurz an der Kasse scannen' },
  { icon: Stamp, title: 'Stempel sammeln', text: 'Automatisch gutgeschrieben' },
] as const;

function SceneSteps() {
  const start = 18.4;
  return (
    <div className="scene px-9 pt-[250px]" style={anim(a('p-fade-in', 0.01, start), a('p-fade-out-up', 0.6, 22.0, { fill: 'forwards' }))}>
      <div style={anim(a('p-fade-up', 0.8, start + 0.1))}>
        <Eyebrow className="text-foam">So einfach geht’s</Eyebrow>
        <h2 className="mt-3 text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-sand">
          Drei Schritte
          <br />
          zur Gratis-Bowl.
        </h2>
      </div>

      <ol className="mt-10 space-y-4 p-0">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="list-none" style={anim(a('p-fade-up', 0.8, start + 0.7 + i * 0.45))}>
            <div className="glass flex items-center gap-5 rounded-[26px] px-5 py-5">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/20">
                <Icon className="h-6 w-6 text-foam" strokeWidth={1.8} />
              </span>
              <div>
                <p className="text-[20px] font-semibold text-sand">{title}</p>
                <p className="mt-0.5 text-[15px] text-sand/55">{text}</p>
              </div>
              <span className="tabular ml-auto text-[15px] font-semibold text-sand/30">0{i + 1}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Szene 6 – Abschluss                                                 */
/* ------------------------------------------------------------------ */
function SceneOutro() {
  const start = 22.5;
  return (
    <div className="scene grid place-items-center" style={anim(a('p-fade-in', 0.01, start))}>
      <div className="flex flex-col items-center text-center">
        <div className="relative" style={anim(a('p-scale-in', 1.1, start + 0.1))}>
          <div className="absolute -inset-10 rounded-full bg-foam/20 blur-3xl" aria-hidden="true" />
          <BrandMonogram className="relative h-24 w-24 drop-shadow-[0_18px_40px_rgba(0,0,0,0.5)]" />
        </div>
        <div className="mt-8" style={anim(a('p-fade-up', 1.0, start + 0.5))}>
          <BrandLogo width={14} />
        </div>
        <p className="mt-12 text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-sand" style={anim(a('p-fade-up', 0.9, start + 1.0))}>
          Sammle jetzt deinen
          <br />
          ersten Stempel.
        </p>
        <div className="mt-8" style={anim(a('p-fade-up', 0.9, start + 1.5))}>
          <span className="glass-subtle inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-medium text-sand/80">
            <Stamp className="h-4 w-4 text-gold" strokeWidth={2} />
            Digitale Stempelkarte · in jedem Store
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Promo() {
  return (
    <div className="promo-stage">
      <style>{progressKeyframes(PROGRESS_START, PROGRESS_END)}</style>
      <div className="absolute inset-0" style={anim(a('p-drift', PROMO_DURATION, 0, { ease: 'ease-in-out' }))}>
        <AmbientBackground />
      </div>

      <SceneIntro />
      <SceneCard />
      <SceneReward />
      <SceneSteps />
      <SceneOutro />

      {/* Abblende am Ende */}
      <div className="pointer-events-none absolute inset-0 bg-black" style={anim(a('p-fade-in', 0.7, PROMO_DURATION - 0.7, { ease: 'ease-in' }))} />
    </div>
  );
}
