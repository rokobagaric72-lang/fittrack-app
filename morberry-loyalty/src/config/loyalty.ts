import type { LoyaltyCard } from '../types/loyalty';

/**
 * Demo card shown only in development (or with VITE_ALLOW_PREVIEW=true) when no server is reachable.
 * Production never shows invented data — it shows the last confirmed card or an error state.
 */
export const PREVIEW_CARD: LoyaltyCard = {
  cardId: '00000000',
  memberNumber: 'Vorschau',
  stamps: 1,
  totalStamps: 10,
  round: 1,
  rewardStatus: 'collecting',
  reward: {
    id: 'free-bowl',
    title: 'Deine nächste Bowl geht auf uns!',
    description: 'Eine Signature Bowl deiner Wahl – mit echtem Açaí, frisch für dich gemacht.',
  },
  rewardsRedeemed: 0,
  lastStampAt: null,
  lastEvent: null,
  updatedAt: new Date(0).toISOString(),
  walletPass: { available: false },
};

export const ALLOW_PREVIEW = import.meta.env.DEV || import.meta.env.VITE_ALLOW_PREVIEW === 'true';

/** Polling fallback while the live connection is down. */
export const FALLBACK_POLL_MS = 20_000;
