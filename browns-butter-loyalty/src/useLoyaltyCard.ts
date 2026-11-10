import { useCallback, useEffect, useRef, useState } from 'react';
import { REFRESH_INTERVAL_MS } from './config/loyalty';
import { fetchCard } from './services/loyaltyService';
import type { CardSource, LoyaltyCard } from './types/loyalty';

export function useLoyaltyCard() {
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [source, setSource] = useState<CardSource>('preview');
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const result = await fetchCard();
      setCard(result.card);
      setSource(result.source);
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, REFRESH_INTERVAL_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [load]);

  return { card, source };
}
