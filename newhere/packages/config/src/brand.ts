/**
 * Central brand definition. Change these values to rebrand – no other code changes needed.
 */
export const BRAND = {
  name: 'NewHere',
  /** The wordmark includes the trailing dot. */
  wordmark: 'NewHere.',
  slogan: { en: 'Your new life starts here.', de: 'Dein neues Leben beginnt hier.' },
  category: 'Digital Relocation, Integration & Life Management Platform',
  /** Shown wherever users might confuse us with an authority. */
  independenceNotice: {
    en: 'NewHere is an independent technology product and not a government authority.',
    de: 'NewHere ist ein unabhängiges Technologieprodukt und keine staatliche Behörde.',
  },
  supportEmail: 'support@example.invalid',
  bundleId: 'app.newhere.mobile',
  scheme: 'newhere',
} as const;
