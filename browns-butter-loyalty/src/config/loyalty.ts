import type { LoyaltyCard } from '../types/loyalty';

/**
 * Defaults used when no backend is reachable (e.g. static preview).
 * In production, the backend is the single source of truth for stamps and rewards.
 */
export const TOTAL_STAMPS = 10;
export const INITIAL_STAMPS = 1;

export const PREVIEW_CARD: LoyaltyCard = {
  cardId: 'PREVIEW',
  stamps: INITIAL_STAMPS,
  totalStamps: TOTAL_STAMPS,
  reward: {
    id: 'free-cookie',
    title: 'Dein nächster Cookie geht auf uns!',
    description: 'Ein Signature-Cookie deiner Wahl – frisch gebacken, warm und schokoladig.',
  },
  walletPass: { available: false },
  updatedAt: new Date(0).toISOString(),
};

/** How often the card refreshes while visible, so in-store stamps appear live. */
export const REFRESH_INTERVAL_MS = 15_000;
