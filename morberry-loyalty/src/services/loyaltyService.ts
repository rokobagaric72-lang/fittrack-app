/**
 * Customer client. The device only holds an opaque card token that allows reading its own card,
 * fetching its QR code and exporting/deleting its data. There is intentionally no way to add stamps.
 */
import { api, ApiError } from '../lib/api';
import type { LoyaltyCard, PublicConfig } from '../types/loyalty';

const TOKEN_KEY = 'mb.loyalty.token';
const CACHE_KEY = 'mb.loyalty.card';

const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private mode */
    }
  },
  remove(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

export const getToken = () => storage.get(TOKEN_KEY);

export function forgetCard() {
  storage.remove(TOKEN_KEY);
  storage.remove(CACHE_KEY);
}

export function isLoyaltyCard(value: unknown): value is LoyaltyCard {
  const v = value as LoyaltyCard;
  return !!v && typeof v.cardId === 'string' && Number.isInteger(v.stamps) && Number.isInteger(v.totalStamps) && v.totalStamps > 0 && typeof v.reward?.title === 'string';
}

export function cachedCard(): LoyaltyCard | null {
  try {
    const parsed: unknown = JSON.parse(storage.get(CACHE_KEY) ?? 'null');
    return isLoyaltyCard(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export const rememberCard = (card: LoyaltyCard) => storage.set(CACHE_KEY, JSON.stringify(card));

export const fetchConfig = () => api<PublicConfig>('/api/config', { timeoutMs: 6000 });

export async function registerCard() {
  const { token } = await api<{ cardId: string; token: string }>('/api/loyalty/cards', { method: 'POST', body: { acceptPrivacy: true } });
  storage.set(TOKEN_KEY, token);
  return token;
}

export async function fetchCard(token: string) {
  const card = await api<LoyaltyCard>('/api/loyalty/card', { token });
  if (!isLoyaltyCard(card)) throw new ApiError(500, 'invalid_payload');
  rememberCard(card);
  return card;
}

export const fetchQr = (token: string) => api<{ code: string; expiresAt: number }>('/api/loyalty/card/qr', { token });

export async function walletDownloadUrl(token: string) {
  const { url } = await api<{ url: string }>('/api/wallet/pass-link', { method: 'POST', token });
  return url;
}

export async function exportMyData(token: string) {
  const data = await api<unknown>('/api/loyalty/card/export', { token });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'morberry-meine-daten.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function deleteMyCard(token: string) {
  await api('/api/loyalty/card', { method: 'DELETE', token });
  forgetCard();
}

/**
 * Live updates over Server-Sent Events. Uses fetch streaming (EventSource cannot send the
 * Authorization header, and the token must not end up in URLs or server logs).
 */
export async function streamCardEvents(token: string, onEvent: (event: string, data: unknown) => void, signal: AbortSignal) {
  const res = await fetch('/api/loyalty/card/events', { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal });
  if (res.status === 401) throw new ApiError(401, 'unauthorized');
  if (!res.ok || !res.body) throw new ApiError(res.status, 'stream_failed');
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    let idx;
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      let event = 'message';
      let data = '';
      for (const line of chunk.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (data) {
        try {
          onEvent(event, JSON.parse(data));
        } catch {
          /* ignore malformed event */
        }
      }
    }
  }
}
