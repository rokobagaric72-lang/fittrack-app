import type { OnboardingProfile } from './types';

/** Neutral starting profile: nothing is assumed about the user. */
export function emptyProfile(locale: OnboardingProfile['locale'] = 'en'): OnboardingProfile {
  return {
    locale,
    situation: 'planning',
    purpose: 'unsure',
    citizenship: 'unknown',
    hasVisa: 'unknown',
    hasResidencePermit: 'unknown',
    location: { country: 'DE' },
    dates: {},
    progress: {},
    goals: [],
  };
}
