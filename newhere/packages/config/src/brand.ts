/**
 * Central brand definition. Change these values to rebrand – no other code changes needed.
 */
export const BRAND = {
  name: 'NewHere',
  /** Lowercase wordmark; the trailing dot is a recurring brand element (rendered in Electric Lime). */
  wordmark: 'newhere.',
  slogan: {
    en: 'Your new life starts here.',
    de: 'Dein neues Leben beginnt hier.',
    ar: 'حياتك الجديدة تبدأ هنا.',
    uk: 'Твоє нове життя починається тут.',
  },
  /** Secondary marketing statements (EN). */
  statements: [
    'New country. New life.',
    'Find your way. Find your people.',
    'Everything you need to belong.',
    'Big changes. Small steps.',
    'The world is your home.',
    'A little closer to home.',
    'Your journey, made simple.',
  ],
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
