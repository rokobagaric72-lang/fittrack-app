import { emptyProfile } from '@newhere/domain';
import { describe, expect, it } from 'vitest';
import { onboardingProfileSchema, reminderSchema, signUpSchema } from '../src';

describe('onboarding profile schema', () => {
  it('accepts the neutral empty profile', () => {
    expect(onboardingProfileSchema.safeParse(emptyProfile('de')).success).toBe(true);
  });
  it('rejects invalid dates, postal codes and unknown fields', () => {
    const p = emptyProfile();
    expect(onboardingProfileSchema.safeParse({ ...p, dates: { moveIn: '2026-02-30' } }).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({ ...p, location: { country: 'DE', postalCode: '6428' } }).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({ ...p, nationality: 'X' }).success).toBe(false);
    expect(onboardingProfileSchema.safeParse({ ...p, dates: { birthday: '2000-01-01' } }).success).toBe(false);
  });
  it('accepts a complete profile', () => {
    const r = onboardingProfileSchema.safeParse({
      ...emptyProfile('en'),
      situation: 'just_arrived',
      purpose: 'study',
      citizenship: 'third_country',
      location: { country: 'DE', state: 'HE', city: 'Darmstadt', postalCode: '64283' },
      dates: { moveIn: '2026-10-01' },
      progress: { hasHousing: 'yes' },
      goals: ['german', 'friends'],
    });
    expect(r.success).toBe(true);
  });
});

describe('auth schemas', () => {
  it('requires matching passwords, min length and consent', () => {
    const ok = { email: 'Test.User@Example.org ', password: 'correct-horse', passwordConfirm: 'correct-horse', consent: true };
    const parsed = signUpSchema.parse(ok);
    expect(parsed.email).toBe('test.user@example.org');
    expect(signUpSchema.safeParse({ ...ok, passwordConfirm: 'x' }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: 'short', passwordConfirm: 'short' }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, consent: false }).success).toBe(false);
  });
});

describe('reminder schema', () => {
  it('validates reminders', () => {
    const r = { title: 'Termin', dueDate: '2027-01-10', daysBefore: [7, 1], hour: 9, minute: 0, kind: 'personal' as const };
    expect(reminderSchema.safeParse(r).success).toBe(true);
    expect(reminderSchema.safeParse({ ...r, daysBefore: [] }).success).toBe(false);
    expect(reminderSchema.safeParse({ ...r, hour: 25 }).success).toBe(false);
  });
});
