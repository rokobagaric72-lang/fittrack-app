import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HowItWorks } from './components/HowItWorks';
import { LoyaltyCard, LoyaltyCardSkeleton } from './components/LoyaltyCard';
import { RewardSection } from './components/RewardSection';
import { WalletButton } from './components/WalletButton';
import { TOTAL_STAMPS } from './config/loyalty';
import { useLoyaltyCard } from './useLoyaltyCard';

function remainingMessage(remaining: number) {
  if (remaining <= 0) return 'Dein Gratis-Cookie wartet auf dich!';
  if (remaining === 1) return 'Nur noch 1 Cookie bis zur Belohnung!';
  return `Nur noch ${remaining} Cookies bis zur Belohnung!`;
}

export default function App() {
  const { card, source } = useLoyaltyCard();
  const remaining = card ? Math.max(0, card.totalStamps - card.stamps) : 0;

  return (
    <div className="relative min-h-[100svh] overflow-x-hidden">
      <div className="page-backdrop" aria-hidden>
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
      </div>

      <main className="safe-area relative mx-auto flex w-full max-w-[440px] flex-col gap-8 px-4 pb-10 pt-10 sm:max-w-[480px] sm:pt-16">
        <Header />

        <div className="flex flex-col gap-5">
          {card ? <LoyaltyCard card={card} /> : <LoyaltyCardSkeleton />}

          <p
            className="animate-fade-up text-center font-display text-[19px] font-semibold text-cocoa-800"
            style={{ animationDelay: '440ms' }}
            aria-live="polite"
          >
            {card ? remainingMessage(remaining) : ' '}
          </p>

          <div className="animate-fade-up" style={{ animationDelay: '480ms' }}>
            <WalletButton pass={card?.walletPass ?? { available: false }} />
          </div>
        </div>

        {card && <RewardSection card={card} />}
        <HowItWorks totalStamps={card?.totalStamps ?? TOTAL_STAMPS} />
        <Footer source={card ? source : null} />
      </main>
    </div>
  );
}
