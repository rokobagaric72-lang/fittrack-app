/** Validation for admin-editable program settings. Returns a fully normalised settings object. */
import { HttpError, randomId } from './util.mjs';

const int = (v, min, max, code) => {
  if (!Number.isInteger(v) || v < min || v > max) throw new HttpError(400, 'invalid_setting', { field: code, min, max });
  return v;
};
const str = (v, min, max, field) => {
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) throw new HttpError(400, 'invalid_setting', { field, min, max });
  return v.trim();
};
const dateOrNull = (v, field) => {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || Number.isNaN(Date.parse(v))) throw new HttpError(400, 'invalid_setting', { field });
  return new Date(v).toISOString();
};

export function validateSettings(input, current) {
  const s = { ...current, ...input, reward: { ...current.reward, ...(input?.reward ?? {}) } };
  const out = {
    stampsPerReward: int(s.stampsPerReward, 3, 30, 'stampsPerReward'),
    welcomeStamps: 0,
    reward: {
      id: current.reward.id,
      title: str(s.reward.title, 3, 80, 'reward.title'),
      description: str(s.reward.description ?? '', 0, 200, 'reward.description'),
      imageUrl: null,
    },
    maxStampsPerVisit: int(s.maxStampsPerVisit, 1, 10, 'maxStampsPerVisit'),
    duplicateWindowSeconds: int(s.duplicateWindowSeconds, 0, 3600, 'duplicateWindowSeconds'),
    voidWindowMinutes: int(s.voidWindowMinutes, 0, 1440, 'voidWindowMinutes'),
    promotions: [],
  };
  out.welcomeStamps = int(s.welcomeStamps, 0, out.stampsPerReward - 1, 'welcomeStamps');

  const img = s.reward.imageUrl;
  if (img != null && img !== '') {
    if (typeof img !== 'string' || img.length > 500 || !/^(https:\/\/|\/)[^\s"'<>]+$/.test(img)) throw new HttpError(400, 'invalid_setting', { field: 'reward.imageUrl' });
    out.reward.imageUrl = img;
  }
  // A new reward title means a new reward definition for history purposes.
  if (out.reward.title !== current.reward.title) out.reward.id = randomId('reward');

  if (!Array.isArray(s.promotions) || s.promotions.length > 20) throw new HttpError(400, 'invalid_setting', { field: 'promotions' });
  out.promotions = s.promotions.map((p, i) => {
    const promo = {
      id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{4,40}$/.test(p.id) ? p.id : randomId('promo'),
      name: str(p.name, 2, 60, `promotions[${i}].name`),
      multiplier: int(p.multiplier, 2, 3, `promotions[${i}].multiplier`),
      startsAt: dateOrNull(p.startsAt, `promotions[${i}].startsAt`),
      endsAt: dateOrNull(p.endsAt, `promotions[${i}].endsAt`),
      active: p.active === true,
    };
    if (promo.startsAt && promo.endsAt && promo.endsAt <= promo.startsAt) throw new HttpError(400, 'invalid_setting', { field: `promotions[${i}].endsAt` });
    return promo;
  });
  return out;
}

/** Shallow list of changed top-level keys for the audit log. */
export function diffSettings(before, after) {
  const changes = {};
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changes[key] = { from: before[key], to: after[key] };
  }
  return changes;
}
