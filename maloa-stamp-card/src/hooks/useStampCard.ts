import { useEffect, useMemo, useState } from 'react';
import { initialStampCard, prototypeLoyaltyService, type LoyaltyService } from '../data/loyaltyService';
import { getProgress, type StampCard } from '../types/loyalty';

/**
 * Liefert die Stempelkarte – read-only.
 * Bewusst ohne Setter: Fortschritt kann im Client nicht verändert werden.
 */
export function useStampCard(service: LoyaltyService = prototypeLoyaltyService) {
  const [card, setCard] = useState<StampCard>(initialStampCard);

  useEffect(() => {
    const controller = new AbortController();
    service
      .getStampCard(controller.signal)
      .then(setCard)
      .catch(() => {
        /* Bei Fehlern bleibt der letzte bekannte Stand sichtbar. */
      });
    return () => controller.abort();
  }, [service]);

  const progress = useMemo(() => getProgress(card), [card]);
  return { card, progress } as const;
}
