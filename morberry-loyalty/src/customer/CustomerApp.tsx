import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { remainingHeadline } from '../../shared/messages.js';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { HowItWorks } from '../components/HowItWorks';
import { LoyaltyCard, LoyaltyCardSkeleton } from '../components/LoyaltyCard';
import { RewardSection } from '../components/RewardSection';
import { Toast } from '../components/Toast';
import { WalletButton } from '../components/WalletButton';
import { Onboarding } from './Onboarding';
import { useCustomerCard } from './useCustomerCard';
import { useRotatingQr } from './useRotatingQr';

export default function CustomerApp() {
  const { phase, card, source, config, token, moment, clearMoment, create, remove, refresh } = useCustomerCard();
  const { code } = useRotatingQr(token, phase === 'ready' && source === 'server', card ? `${card.round}-${card.stamps}-${card.updatedAt}` : '');
  const [pulseKey, setPulseKey] = useState(0);
  const [celebrate, setCelebrate] = useState<number | null>(null);

  useEffect(() => {
    if (!moment) return;
    if (moment.kind !== 'redeemed') setPulseKey((k) => k + 1);
    if (moment.kind === 'unlocked') setCelebrate(moment.id);
  }, [moment]);

  const total = card?.totalStamps ?? config?.stampsPerReward ?? 10;

  return (
    <div className="relative min-h-[100svh] overflow-x-hidden">
      <div className="page-backdrop" aria-hidden>
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
      </div>

      {moment && <Toast id={moment.id} title={moment.title} body={moment.body} tone={moment.kind === 'unlocked' ? 'gold' : 'default'} onDone={clearMoment} />}

      <main className="safe-area relative mx-auto flex w-full max-w-[440px] flex-col gap-8 px-4 sm:max-w-[480px] sm:pt-14">
        <Header />

        {phase === 'loading' && <LoyaltyCardSkeleton />}

        {phase === 'onboarding' && <Onboarding config={config} onCreate={create} />}

        {phase === 'unavailable' && (
          <section className="glass-panel rounded-card px-6 py-8 text-center" role="alert">
            <h2 className="font-display text-[22px] font-bold text-plum-900">Gerade keine Verbindung</h2>
            <p className="mx-auto mt-2 max-w-[18rem] text-[14px] leading-relaxed text-plum-700/75">Deine Karte ist sicher gespeichert. Bitte versuch es in einem Moment noch einmal.</p>
            <button type="button" onClick={() => location.reload()} className="mt-5 inline-flex h-12 items-center gap-2 rounded-control bg-plum-800 px-5 text-[14.5px] font-semibold text-white">
              <RefreshCw className="h-4 w-4" aria-hidden /> Erneut versuchen
            </button>
          </section>
        )}

        {phase === 'ready' && card && (
          <>
            <div className="flex flex-col gap-5">
              <LoyaltyCard card={card} source={source} qrCode={source === 'server' ? code : null} pulseKey={pulseKey} />
              <p className="animate-fade-up text-center font-display text-[20px] font-bold leading-snug text-plum-800 [text-wrap:balance]" style={{ animationDelay: '320ms' }} aria-live="polite">
                {remainingHeadline(card.stamps, card.totalStamps).replace('Gratis-Bowl', 'Gratis\u2011Bowl')}
              </p>
              {source === 'cached' && (
                <button type="button" onClick={() => void refresh()} className="mx-auto -mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-plum-600">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Aktualisieren
                </button>
              )}
              <div className="animate-fade-up" style={{ animationDelay: '360ms' }}>
                <WalletButton pass={card.walletPass} token={source === 'server' ? token : null} />
              </div>
            </div>
            <RewardSection card={card} celebrateSeed={celebrate} />
          </>
        )}

        <HowItWorks totalStamps={total} />
        <Footer source={phase === 'ready' ? source : null} token={token} onDelete={remove} />
      </main>
    </div>
  );
}
