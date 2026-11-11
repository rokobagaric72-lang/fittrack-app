// Customer-facing texts shared by the web app, the staff app and the Wallet pass.
// Plain ESM so both Node (server) and Vite (frontend) can import it.

/** @param {number} n */
export const bowls = (n) => (n === 1 ? '1 Bowl' : `${n} Bowls`);

/**
 * @param {number} stamps
 * @param {number} target
 */
export function progress(stamps, target) {
  const safeTarget = Math.max(1, Math.floor(target) || 1);
  const s = Math.max(0, Math.min(Math.floor(stamps) || 0, safeTarget));
  return {
    stamps: s,
    target: safeTarget,
    remaining: safeTarget - s,
    percent: Math.round((s / safeTarget) * 100),
    complete: s >= safeTarget,
  };
}

/** Big line under the card. */
export function remainingHeadline(stamps, target) {
  const p = progress(stamps, target);
  if (p.complete) return 'Deine Gratis-Bowl wartet auf dich!';
  return `Nur noch ${bowls(p.remaining)} bis zu deiner Gratis-Bowl!`;
}

/** In-app toast after a confirmed new stamp. */
export function stampToast(stamps, target, added = 1) {
  const p = progress(stamps, target);
  return {
    title: added > 1 ? `Yay! ${added} neue Stempel sind da.` : 'Yay! Dein neuer Stempel ist da.',
    body: p.complete
      ? 'Geschafft! Deine Gratis-Bowl wartet auf dich.'
      : `${p.stamps} von ${p.target} – nur noch ${bowls(p.remaining)} bis zu deiner Gratis-Bowl!`,
  };
}

export const REDEEMED_TOAST = {
  title: 'Guten Appetit!',
  body: 'Deine Belohnung wurde erfolgreich eingelöst. Deine neue Runde startet jetzt.',
};

/**
 * One status line for the Wallet pass. It is the only field with a changeMessage,
 * so every confirmed change produces exactly one lock-screen notification.
 * @param {{ stamps: number, target: number, round: number, lastEvent?: string }} s
 */
export function walletStatus({ stamps, target, round, lastEvent }) {
  const p = progress(stamps, target);
  if (p.complete) return 'Geschafft! Deine Gratis-Bowl wartet auf dich.';
  if (p.stamps === 0) {
    return round > 1 && lastEvent === 'redeem'
      ? 'Deine Belohnung wurde erfolgreich eingelöst.'
      : 'Hol dir deinen ersten Stempel an der Kasse.';
  }
  if (p.remaining <= 2) return `Nur noch ${bowls(p.remaining)} bis zu deiner Belohnung!`;
  return `Ein neuer Stempel ist da! Du bist jetzt bei ${p.stamps} von ${p.target}.`;
}
