/**
 * Datenmodell der MA'LOA-Stempelkarte.
 *
 * Der Client ist ausschließlich *lesend*: Stempel werden nur serverseitig
 * (z. B. durch das Kassensystem nach einem verifizierten Kauf) vergeben.
 * Alle Typen sind deshalb `readonly` – die UI hat keine API, um Stempel
 * hinzuzufügen oder den Fortschritt zu verändern.
 */

export type StampStatus = 'stamped' | 'empty';

export interface Stamp {
  /** Position auf der Karte, 1-basiert (1 … requiredStamps). */
  readonly position: number;
  readonly status: StampStatus;
  /** ISO-8601-Zeitstempel der Vergabe – vom Server gesetzt. */
  readonly stampedAt?: string;
  /** Filiale, in der der Stempel vergeben wurde – vom Server gesetzt. */
  readonly storeName?: string;
}

export interface Reward {
  readonly title: string;
  readonly description: string;
}

export interface StampCard {
  readonly cardId: string;
  readonly requiredStamps: number;
  readonly stamps: readonly Stamp[];
  readonly reward: Reward;
  /** Serverzeit des letzten Updates – nützlich für Caching/ETags. */
  readonly updatedAt: string;
}

/** Abgeleitete, rein darstellende Werte. */
export interface StampProgress {
  readonly collected: number;
  readonly required: number;
  readonly remaining: number;
  /** 0 … 100 */
  readonly percent: number;
  readonly isComplete: boolean;
}

export function getProgress(card: StampCard): StampProgress {
  const collected = card.stamps.filter((s) => s.status === 'stamped').length;
  const required = card.requiredStamps;
  const remaining = Math.max(required - collected, 0);
  return {
    collected,
    required,
    remaining,
    percent: Math.round((Math.min(collected, required) / required) * 100),
    isComplete: remaining === 0,
  };
}
