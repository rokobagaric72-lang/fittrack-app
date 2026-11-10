import type { StampCard } from '../types/loyalty';

/**
 * Zugriff auf die Stempelkarte.
 *
 * Prototyp: liefert eine feste Karte mit genau einem vorausgefüllten Stempel.
 *
 * Später: `GET /api/loyalty/card` (authentifiziert, z. B. per Session-Cookie).
 * Die Vergabe neuer Stempel passiert NICHT hier, sondern ausschließlich
 * serverseitig – etwa `POST /api/loyalty/stamps` aus dem Kassensystem mit
 * Mitarbeiter-Auth, Kauf-Referenz und Idempotency-Key. Der Client erhält nur
 * das Ergebnis und kann es nicht verändern.
 */

const REQUIRED_STAMPS = 10;

function buildPrototypeCard(): StampCard {
  const stamps = Array.from({ length: REQUIRED_STAMPS }, (_, i) =>
    i === 0
      ? Object.freeze({
          position: 1,
          status: 'stamped' as const,
          stampedAt: '2026-11-10T12:30:00.000Z',
          storeName: 'MA’LOA',
        })
      : Object.freeze({ position: i + 1, status: 'empty' as const }),
  );

  return Object.freeze({
    cardId: 'proto-0001',
    requiredStamps: REQUIRED_STAMPS,
    stamps: Object.freeze(stamps),
    reward: Object.freeze({
      title: 'Deine 10. Bowl geht auf uns!',
      description: 'Hol dir deine Lieblings-Bowl als Belohnung.',
    }),
    updatedAt: '2026-11-10T12:30:00.000Z',
  });
}

export interface LoyaltyService {
  getStampCard(signal?: AbortSignal): Promise<StampCard>;
}

/** Prototyp-Implementierung – synchron verfügbar, damit Stempel 1 sofort sichtbar ist. */
export const prototypeLoyaltyService: LoyaltyService = {
  async getStampCard() {
    return buildPrototypeCard();
  },
};

/** Spätere Backend-Implementierung (nur lesend). */
export function createHttpLoyaltyService(baseUrl = '/api'): LoyaltyService {
  return {
    async getStampCard(signal) {
      const res = await fetch(`${baseUrl}/loyalty/card`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!res.ok) throw new Error(`Stempelkarte konnte nicht geladen werden (${res.status})`);
      return (await res.json()) as StampCard;
    },
  };
}

export const initialStampCard: StampCard = buildPrototypeCard();
