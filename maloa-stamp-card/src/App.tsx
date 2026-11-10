import { AmbientBackground } from './components/AmbientBackground';
import { Header } from './components/Header';
import { HowItWorks } from './components/HowItWorks';
import { RewardCard } from './components/RewardCard';
import { StampCard } from './components/StampCard';
import { useStampCard } from './hooks/useStampCard';

export default function App() {
  const { card, progress } = useStampCard();
  const bowlWord = progress.remaining === 1 ? 'Bowl' : 'Bowls';

  return (
    <>
      <AmbientBackground />
      <main className="pt-safe pb-safe mx-auto w-full max-w-[30rem] px-5 sm:px-6 lg:max-w-6xl lg:px-10">
        <div className="lg:grid lg:min-h-[100dvh] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14 lg:py-12">
          <div className="pt-4 lg:pt-0">
            <Header />
            <div className="mt-8 lg:mt-10">
              <StampCard card={card} progress={progress} />
            </div>
          </div>

          <div className="mt-10 space-y-5 lg:mt-0">
            <div className="animate-rise px-1" style={{ ['--delay' as string]: '320ms' }}>
              <h2 className="text-balance text-[1.4rem] font-semibold leading-tight tracking-tight text-sand sm:text-[1.6rem]">
                {progress.isComplete ? 'Deine Gratis-Bowl wartet!' : `Noch ${progress.remaining} ${bowlWord} bis zu deinem Reward!`}
              </h2>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-sand/60">
                Jede Bowl bringt dich näher ans Ziel. Zeig deine Karte beim nächsten Besuch – wir stempeln für dich.
              </p>
            </div>

            <RewardCard reward={card.reward} progress={progress} />
            <HowItWorks />

            <p className="animate-rise px-2 pt-1 text-center text-[0.68rem] leading-relaxed text-sand/35 lg:text-left" style={{ ['--delay' as string]: '640ms' }}>
              Stempel werden ausschließlich an der Kasse nach deinem Einkauf vergeben. Ein Stempel pro Bowl.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
