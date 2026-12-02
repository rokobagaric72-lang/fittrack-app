import { emptyProfile, type OnboardingProfile } from '../src';

/** Synthetic personas only – no real personal data. */
export function persona(overrides: Partial<OnboardingProfile>): OnboardingProfile {
  const base = emptyProfile('en');
  return {
    ...base,
    ...overrides,
    location: { ...base.location, ...overrides.location },
    dates: { ...overrides.dates },
    progress: { ...overrides.progress },
    goals: overrides.goals ?? [],
  };
}

export const TODAY = '2026-12-02';
