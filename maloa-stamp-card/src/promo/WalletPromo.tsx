import type { CSSProperties, ReactNode } from 'react';
import { Gift, MoreHorizontal, Plus } from 'lucide-react';
import { AmbientBackground } from '../components/AmbientBackground';
import { BrandLogo, BrandMonogram } from '../components/BrandLogo';
import { MaloaStamp } from '../components/MaloaStamp';
import { a, anim } from './timeline';

/**
 * Konzeptvideo: So könnte die MA’LOA-Stempelkarte als Wallet-Pass aussehen.
 * 9:16, 26 s. Der Ablauf (Stempel nach Scan an der Kasse) ist inszeniert.
 */

export const WALLET_DURATION = 26;

/* ---------------------------- Zeitplan ---------------------------- */
const T = {
  phoneIn: 0.2,
  tap: 3.0,
  open: 3.3,
  scan: 8.2,
  stamp2: 9.9,
  notify1In: 10.3,
  notify1Out: 12.9,
  rewardStamp: 16.7,
  notify2In: 17.1,
  notify2Out: 19.7,
  outro: 20.4,
  end: WALLET_DURATION,
};

const STAMP_TIMES: Record<number, number> = { 1: 0, 2: T.stamp2 };
for (let i = 3; i <= 9; i++) STAMP_TIMES[i] = 13.3 + (i - 3) * 0.45;
STAMP_TIMES[10] = T.rewardStamp;

/* ------------------------- Hilfskomponenten ------------------------ */

/** Zeigt nacheinander verschiedene Inhalte an derselben Stelle. */
function Swap({ items, className = '', style }: { items: { t: number; node: ReactNode }[]; className?: string; style?: CSSProperties }) {
  return (
    <span className={`relative inline-grid ${className}`} style={style}>
      {items.map((item, i) => {
        const entries: string[] = [];
        if (i > 0) entries.push(a('p-fade-up', 0.35, item.t));
        if (i < items.length - 1) entries.push(a('p-fade-out-up', 0.25, items[i + 1].t, { fill: 'forwards' }));
        return (
          <span key={i} className="[grid-area:1/1]" style={entries.length ? anim(...entries) : undefined}>
            {item.node}
          </span>
        );
      })}
    </span>
  );
}

function stampValues(format: (n: number) => ReactNode) {
  return Array.from({ length: 10 }, (_, i) => ({ t: STAMP_TIMES[i + 1], node: format(i + 1) }));
}

/** Pseudo-QR-Code (nur Optik), deterministisch erzeugt. */
function QrCode({ size = 25 }: { size?: number }) {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const cells: ReactNode[] = [];
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inFinder(x, y)) continue;
      if (rand() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" />);
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`f${x}${y}`}>
      <rect x={x} y={y} width="7" height="7" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full" fill="#0b0f0f" shapeRendering="crispEdges">
      {finder(0, 0)}
      {finder(size - 7, 0)}
      {finder(0, size - 7)}
      {cells}
    </svg>
  );
}

function StatusBar() {
  return (
    <div className="relative z-20 flex h-[46px] items-center justify-between px-[26px] pt-[6px] text-[13px] font-semibold text-white">
      <span className="tabular">12:30</span>
      <span className="flex items-center gap-[5px]">
        <svg viewBox="0 0 18 12" className="h-[10px] w-[16px]" fill="#fff">
          <rect x="0" y="8" width="3" height="4" rx="0.8" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="0.8" />
          <rect x="10" y="3" width="3" height="9" rx="0.8" />
          <rect x="15" y="0" width="3" height="12" rx="0.8" />
        </svg>
        <svg viewBox="0 0 16 12" className="h-[10px] w-[14px]" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round">
          <path d="M1.5 4.5a9.5 9.5 0 0 1 13 0" />
          <path d="M4 7.2a6 6 0 0 1 8 0" />
          <circle cx="8" cy="10" r="1" fill="#fff" stroke="none" />
        </svg>
        <span className="relative ml-[2px] inline-block h-[11px] w-[22px] rounded-[3.5px] border border-white/50 p-[1.5px]">
          <span className="block h-full w-[78%] rounded-[2px] bg-white" />
        </span>
      </span>
    </div>
  );
}

/* --------------------------- Wallet-Pass --------------------------- */

function PassLabel({ children }: { children: ReactNode }) {
  return <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-foam/70">{children}</p>;
}

function StripSlot({ position }: { position: number }) {
  const t = STAMP_TIMES[position];
  const isReward = position === 10;
  return (
    <div className="relative aspect-square w-full">
      <div className="absolute inset-0 grid place-items-center rounded-full border border-white/25 bg-white/[0.06]">
        {isReward ? (
          <Gift className="h-[42%] w-[42%] text-gold/80" strokeWidth={1.7} />
        ) : (
          <span className="tabular text-[11px] font-medium text-sand/40">{position}</span>
        )}
      </div>
      <div
        className={`absolute inset-0 grid place-items-center rounded-full ${
          isReward
            ? 'bg-[radial-gradient(110%_110%_at_30%_20%,#fff4e0_0%,#e6cfa5_55%,#c9a87e_100%)] shadow-[0_0_18px_rgba(201,168,126,0.8)]'
            : 'bg-[radial-gradient(110%_110%_at_30%_20%,#ffffff_0%,#f4f0e8_50%,#d8e2e2_100%)] shadow-[0_0_14px_rgba(207,228,223,0.45)]'
        }`}
        style={position === 1 ? undefined : anim(a('p-slot-fill', 0.25, t, { ease: 'ease-out' }))}
      >
        <span className="grid h-full w-full place-items-center" style={position === 1 ? undefined : anim(a('p-press', 0.55, t))}>
          {isReward ? (
            <Gift className="h-[46%] w-[46%] -rotate-[8deg] text-lagoon-700" strokeWidth={2} />
          ) : (
            <MaloaStamp number={position} animate={false} />
          )}
        </span>
      </div>
      {position !== 1 && (
        <span
          className={`pointer-events-none absolute inset-0 rounded-full border-2 ${isReward ? 'border-gold' : 'border-foam/80'}`}
          style={anim(a('p-ring', 0.7, t + 0.12, { ease: 'ease-out' }))}
        />
      )}
    </div>
  );
}

function WalletPass() {
  return (
    <div className="relative overflow-hidden rounded-[13px] bg-[linear-gradient(170deg,#0a5654_0%,#004443_45%,#013a39_100%)] shadow-[0_20px_40px_-12px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/10">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 pb-2.5 pt-3">
        <div className="flex items-center gap-2">
          <BrandMonogram className="h-[26px] w-[26px]" />
          <BrandLogo width={3.6} showSubline={false} />
        </div>
        <div className="text-right">
          <PassLabel>Stempel</PassLabel>
          <Swap className="text-[16px] font-semibold leading-tight text-sand" items={stampValues((n) => <span className="tabular">{n}/10</span>)} />
        </div>
      </div>

      {/* Strip mit Stempeln */}
      <div className="relative overflow-hidden bg-[radial-gradient(120%_140%_at_20%_0%,#0d625e_0%,#023634_60%,#012a29_100%)] px-4 py-3.5">
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-foam/10 blur-2xl" />
        <div
          className="absolute inset-0 bg-[radial-gradient(80%_120%_at_85%_100%,rgba(201,168,126,0.45),transparent_70%)]"
          style={anim(a('p-fade-in', 0.9, T.rewardStamp + 0.2))}
        />
        <div className="relative grid grid-cols-5 gap-x-[11px] gap-y-[9px]">
          {Array.from({ length: 10 }, (_, i) => (
            <StripSlot key={i} position={i + 1} />
          ))}
        </div>
      </div>

      {/* Felder */}
      <div className="grid grid-cols-2 gap-y-3 px-3.5 pt-3">
        <div>
          <PassLabel>Reward</PassLabel>
          <Swap
            className="text-[14px] font-medium text-sand"
            items={[
              { t: 0, node: 'Gratis-Bowl' },
              { t: T.rewardStamp + 0.2, node: <span className="whitespace-nowrap text-gold">Jetzt einlösen</span> },
            ]}
          />
        </div>
        <div className="text-right">
          <PassLabel>Noch</PassLabel>
          <Swap
            className="text-[14px] font-medium text-sand"
            items={stampValues((n) => (n === 10 ? '0 Bowls' : `${10 - n} ${10 - n === 1 ? 'Bowl' : 'Bowls'}`))}
          />
        </div>
        <div>
          <PassLabel>Mitglied</PassLabel>
          <p className="tabular text-[13px] text-sand/90">Nr. 0001</p>
        </div>
        <div className="text-right">
          <PassLabel>Gültig in</PassLabel>
          <p className="text-[13px] text-sand/90">Allen Stores</p>
        </div>
      </div>

      {/* QR */}
      <div className="flex flex-col items-center pb-4 pt-4">
        <div className="relative h-[118px] w-[118px] overflow-hidden rounded-[10px] bg-white p-[9px]">
          <QrCode />
          <div
            className="absolute inset-x-0 top-0 h-[3px] opacity-0 bg-[#2ee6c5] shadow-[0_0_14px_4px_rgba(46,230,197,0.7)]"
            style={anim(a('w-scan', 0.8, T.scan + 0.3, { ease: 'ease-in-out', iter: '2', fill: 'none' }))}
          />
        </div>
        <p className="tabular mt-1.5 text-[9px] tracking-[0.18em] text-sand/60">0001 · MALOA</p>
      </div>
    </div>
  );
}

/* --------------------- Andere (generische) Karten -------------------- */

function GenericCard({ className, label, sub }: { className: string; label: string; sub: string }) {
  return (
    <div className={`h-[178px] rounded-[13px] p-3.5 shadow-[0_-6px_18px_rgba(0,0,0,0.5)] ${className}`}>
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-semibold text-white/90">{label}</p>
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/60">{sub}</p>
      </div>
    </div>
  );
}

/* ------------------------------ Mitteilung ---------------------------- */

function Notification({ tIn, tOut, title, body }: { tIn: number; tOut: number; title: string; body: string }) {
  return (
    <div
      className="absolute inset-x-2.5 top-[50px] z-30"
      style={anim(a('w-drop', 0.6, tIn), a('w-lift', 0.45, tOut, { fill: 'forwards', ease: 'ease-in' }))}
    >
      <div className="flex items-start gap-2.5 rounded-[18px] bg-[rgba(44,48,48,0.96)] p-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.55)] ring-1 ring-inset ring-white/10 backdrop-blur-xl">
        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[8px] bg-lagoon-800">
          <BrandMonogram className="h-[26px] w-[26px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold text-white">{title}</p>
            <p className="text-[10px] text-white/50">jetzt</p>
          </div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-white/85">{body}</p>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- iPhone ------------------------------ */

function Phone() {
  return (
    <div className="absolute left-1/2 top-[196px] -translate-x-1/2" style={anim(a('p-fade-out', 0.7, T.outro, { fill: 'forwards' }))}>
      <div style={anim(a('p-card-rise', 1.3, T.phoneIn))}>
        <div className="relative h-[700px] w-[330px] rounded-[54px] bg-[#1b1d1e] p-[9px] shadow-[0_0_0_1.5px_#3a3d3f,0_50px_90px_-20px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.08)]">
          {/* Seitentasten */}
          <span className="absolute -left-[3px] top-[130px] h-[28px] w-[3px] rounded-l bg-[#2a2c2e]" />
          <span className="absolute -left-[3px] top-[180px] h-[52px] w-[3px] rounded-l bg-[#2a2c2e]" />
          <span className="absolute -left-[3px] top-[244px] h-[52px] w-[3px] rounded-l bg-[#2a2c2e]" />
          <span className="absolute -right-[3px] top-[200px] h-[80px] w-[3px] rounded-r bg-[#2a2c2e]" />

          <div className="relative h-full w-full overflow-hidden rounded-[45px] bg-black">
            {/* Kamera-Aussparung */}
            <span className="absolute left-1/2 top-[11px] z-40 h-[27px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
            <StatusBar />

            {/* Wallet-Übersicht */}
            <div className="absolute inset-x-0 top-[46px] px-3" style={anim(a('p-fade-out', 0.35, T.open, { fill: 'forwards' }))}>
              <div className="flex items-center justify-between pb-3 pt-2">
                <p className="text-[30px] font-bold tracking-tight text-white">Wallet</p>
                <span className="flex gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                    <Plus className="h-4 w-4 text-white" strokeWidth={2.4} />
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                    <MoreHorizontal className="h-4 w-4 text-white" strokeWidth={2.4} />
                  </span>
                </span>
              </div>
            </div>

            {/* andere Karten im Stapel */}
            <div className="absolute inset-x-3 top-[112px]" style={anim(a('w-slide-away', 0.6, T.open))}>
              <GenericCard className="bg-[linear-gradient(135deg,#3b4250,#232831)]" label="Debitkarte" sub="•••• 2048" />
              <div className="-mt-[124px]">
                <GenericCard className="bg-[linear-gradient(135deg,#5b5f66,#34373c)]" label="Fitnessstudio" sub="Mitglied" />
              </div>
            </div>

            {/* MA’LOA-Pass: wandert beim Antippen nach oben */}
            <div className="absolute inset-x-3 top-[96px]" style={anim(a('w-pass-up', 0.65, T.open, { fill: 'backwards' }))}>
              <WalletPass />
            </div>

            {/* Detail-Kopf: Fertig / … */}
            <div className="absolute inset-x-3 top-[50px] flex items-center justify-between" style={anim(a('p-fade-in', 0.4, T.open + 0.35))}>
              <span className="rounded-full bg-white/15 px-3.5 py-1.5 text-[13px] font-semibold text-white">Fertig</span>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
                <MoreHorizontal className="h-4 w-4 text-white" strokeWidth={2.4} />
              </span>
            </div>

            {/* Tipp-Indikator */}
            <span
              className="absolute left-[140px] top-[420px] z-40 h-12 w-12 rounded-full bg-white/50 ring-2 ring-white/70"
              style={anim(a('w-tap', 0.55, T.tap, { ease: 'ease-out' }))}
            />

            <Notification
              tIn={T.notify1In}
              tOut={T.notify1Out}
              title="MA’LOA"
              body="Stempel erhalten! Noch 8 Bowls bis zu deiner Gratis-Bowl."
            />
            <Notification
              tIn={T.notify2In}
              tOut={T.notify2Out}
              title="MA’LOA"
              body="Deine 10. Bowl geht auf uns! Zeig einfach deinen Pass an der Kasse."
            />

            {/* Home-Indikator */}
            <span className="absolute bottom-[8px] left-1/2 h-[5px] w-[120px] -translate-x-1/2 rounded-full bg-white/80" />
          </div>
          {/* Glasreflex */}
          <span className="pointer-events-none absolute inset-0 rounded-[54px] bg-[linear-gradient(115deg,rgba(255,255,255,0.10)_0%,transparent_30%,transparent_70%,rgba(255,255,255,0.04)_100%)]" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Captions ------------------------------ */

function Captions() {
  const caption = (eyebrow: string, title: ReactNode) => (
    <span className="block text-center">
      <span className="block text-[12px] font-semibold uppercase tracking-[0.32em] text-foam">{eyebrow}</span>
      <span className="mt-2 block text-[30px] font-semibold leading-[1.1] tracking-[-0.02em] text-sand">{title}</span>
    </span>
  );
  return (
    <div className="absolute inset-x-6 top-[58px]" style={anim(a('p-fade-out-up', 0.5, T.outro, { fill: 'forwards' }))}>
      <div style={anim(a('p-fade-up', 0.9, 0.5))}>
        <Swap
          className="w-full"
          items={[
            { t: 0, node: caption('MA’LOA Rewards', 'Deine Stempelkarte im Wallet.') },
            { t: T.open + 0.3, node: caption('Immer dabei', 'Ohne App. Ohne Papier.') },
            { t: T.scan, node: caption('An der Kasse', 'Einfach scannen lassen …') },
            { t: T.stamp2 + 0.1, node: caption('Automatisch', '… und Stempel erhalten.') },
            { t: 13.1, node: caption('Bowl für Bowl', 'Dein Fortschritt live.') },
            { t: T.rewardStamp + 0.1, node: caption('Dein Reward', <>Die 10. Bowl <span className="text-gold">geht auf uns!</span></>) },
          ]}
        />
      </div>
    </div>
  );
}

/* -------------------------------- Outro -------------------------------- */

function Outro() {
  const s = T.outro + 0.3;
  return (
    <div className="scene grid place-items-center" style={anim(a('p-fade-in', 0.01, s))}>
      <div className="flex flex-col items-center text-center">
        <div className="relative" style={anim(a('p-scale-in', 1.1, s + 0.1))}>
          <div className="absolute -inset-10 rounded-full bg-foam/20 blur-3xl" />
          <BrandMonogram className="relative h-24 w-24 drop-shadow-[0_18px_40px_rgba(0,0,0,0.5)]" />
        </div>
        <div className="mt-8" style={anim(a('p-fade-up', 1.0, s + 0.5))}>
          <BrandLogo width={14} />
        </div>
        <p className="mt-12 text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-sand" style={anim(a('p-fade-up', 0.9, s + 1.0))}>
          Deine Stempelkarte.
          <br />
          Direkt im Wallet.
        </p>
        <div className="mt-8" style={anim(a('p-fade-up', 0.9, s + 1.5))}>
          <span className="glass-subtle inline-flex items-center rounded-full px-5 py-2.5 text-[13px] font-medium tracking-wide text-sand/75">
            Konzept · MA’LOA Rewards
          </span>
        </div>
      </div>
    </div>
  );
}

export function WalletPromo() {
  return (
    <div className="promo-stage">
      <div className="absolute inset-0" style={anim(a('p-drift', WALLET_DURATION, 0, { ease: 'ease-in-out' }))}>
        <AmbientBackground />
      </div>
      <Captions />
      <Phone />
      <Outro />
      <div className="pointer-events-none absolute inset-0 bg-black" style={anim(a('p-fade-in', 0.7, WALLET_DURATION - 0.7, { ease: 'ease-in' }))} />
    </div>
  );
}
