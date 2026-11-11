import { PREVIEW_CARD } from '../config/loyalty';
import type { CardSource, LoyaltyCard } from '../types/loyalty';

/**
 * Read-only client for the loyalty backend.
 *
 * Security model: the customer's device only holds an opaque card token that
 * allows READING its own card. Stamps can only be added by staff through
 * the authenticated staff endpoints of the backend — there is intentionally
 * no client method to modify stamps.
 */

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';
const TOKEN_KEY = 'mb.loyalty.token';
const CACHE_KEY = 'mb.loyalty.card';
const TIMEOUT_MS = 4000;

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable (private mode) — card will be re-issued next visit */
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...(init.headers ?? {}) },
    });
    if (!res.ok) throw new ApiError(res.status, `Request failed: ${res.status}`);
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('application/json')) throw new ApiError(res.status, 'Unexpected response');
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function readCachedCard(): LoyaltyCard | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isLoyaltyCard(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedCard(card: LoyaltyCard) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(card));
  } catch {
    /* ignore */
  }
}

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function issueCard(): Promise<string> {
  const { token } = await request<{ token: string }>('/loyalty/cards', { method: 'POST' });
  writeToken(token);
  return token;
}

function isLoyaltyCard(value: unknown): value is LoyaltyCard {
  const v = value as LoyaltyCard;
  return (
    !!v &&
    typeof v.cardId === 'string' &&
    Number.isInteger(v.stamps) &&
    Number.isInteger(v.totalStamps) &&
    v.totalStamps > 0 &&
    typeof v.reward?.title === 'string' &&
    typeof v.walletPass?.available === 'boolean'
  );
}

export async function fetchCard(): Promise<{ card: LoyaltyCard; source: CardSource }> {
  try {
    let token = readToken() ?? (await issueCard());
    let data: unknown;
    try {
      data = await request('/loyalty/card', { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) {
      // Token unknown to the server (e.g. data reset) — issue a fresh card once.
      if (err instanceof ApiError && err.status === 401) {
        token = await issueCard();
        data = await request('/loyalty/card', { headers: { Authorization: `Bearer ${token}` } });
      } else {
        throw err;
      }
    }
    if (!isLoyaltyCard(data)) throw new Error('Invalid card payload');
    const card = { ...data, stamps: Math.max(0, Math.min(data.stamps, data.totalStamps)) };
    writeCachedCard(card);
    return { card, source: 'server' };
  } catch {
    // Offline or server unreachable: never fall back to a fresh-looking card if the
    // customer already has one — show the last known state instead.
    const cached = readCachedCard();
    if (cached) return { card: cached, source: 'cached' };
    return { card: PREVIEW_CARD, source: 'preview' };
  }
}
