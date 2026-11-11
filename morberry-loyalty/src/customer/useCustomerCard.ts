import { useCallback, useEffect, useRef, useState } from 'react';
import { REDEEMED_TOAST, stampToast } from '../../shared/messages.js';
import { ALLOW_PREVIEW, FALLBACK_POLL_MS, PREVIEW_CARD } from '../config/loyalty';
import { ApiError } from '../lib/api';
import {
  cachedCard,
  deleteMyCard,
  fetchCard,
  fetchConfig,
  forgetCard,
  getToken,
  isLoyaltyCard,
  registerCard,
  rememberCard,
  streamCardEvents,
} from '../services/loyaltyService';
import type { CardSource, LoyaltyCard, PublicConfig } from '../types/loyalty';

export type Phase = 'loading' | 'onboarding' | 'ready' | 'unavailable';

export interface CardMoment {
  id: number;
  kind: 'stamp' | 'unlocked' | 'redeemed';
  title: string;
  body: string;
  /** Indices of stamps that just arrived (for the pop-in). */
  newStamps: number[];
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function haptic(pattern: number | number[]) {
  if (reducedMotion()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

export function useCustomerCard() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [source, setSource] = useState<CardSource>('server');
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [moment, setMoment] = useState<CardMoment | null>(null);
  const [live, setLive] = useState(false);
  const [token, setToken] = useState<string | null>(() => getToken());
  const confirmed = useRef<LoyaltyCard | null>(null);
  const momentId = useRef(0);

  /** Applies a server-confirmed card. Only differences between two confirmed states trigger animations. */
  const apply = useCallback((next: LoyaltyCard) => {
    const prev = confirmed.current;
    confirmed.current = next;
    rememberCard(next);
    setCard(next);
    setSource('server');
    setPhase('ready');
    if (!prev || prev.cardId !== next.cardId) return;

    if (next.round > prev.round) {
      setMoment({ id: ++momentId.current, kind: 'redeemed', ...REDEEMED_TOAST, newStamps: [] });
      haptic([20, 40, 20]);
    } else if (next.round === prev.round && next.stamps > prev.stamps) {
      const added = next.stamps - prev.stamps;
      const complete = next.stamps >= next.totalStamps;
      const t = stampToast(next.stamps, next.totalStamps, added);
      setMoment({
        id: ++momentId.current,
        kind: complete ? 'unlocked' : 'stamp',
        ...t,
        newStamps: Array.from({ length: added }, (_, i) => prev.stamps + i),
      });
      haptic(complete ? [30, 60, 30, 60, 60] : 25);
    }
  }, []);

  const handleUnauthorized = useCallback(() => {
    forgetCard();
    confirmed.current = null;
    setToken(null);
    setCard(null);
    setPhase('onboarding');
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      apply(await fetchCard(token));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return handleUnauthorized();
      const cached = confirmed.current ?? cachedCard();
      if (cached) {
        confirmed.current = cached;
        setCard(cached);
        setSource('cached');
        setPhase('ready');
      } else if (ALLOW_PREVIEW) {
        setCard(PREVIEW_CARD);
        setSource('preview');
        setPhase('ready');
      } else setPhase('unavailable');
    }
  }, [token, apply, handleUnauthorized]);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    fetchConfig()
      .then((c) => {
        if (cancelled) return;
        setConfig(c);
        if (!token) setPhase('onboarding');
      })
      .catch(() => {
        if (cancelled || token) return;
        if (ALLOW_PREVIEW) {
          setCard(PREVIEW_CARD);
          setSource('preview');
          setPhase('ready');
        } else setPhase('unavailable');
      });
    if (token) void refresh();
    return () => {
      cancelled = true;
    };
  }, [token, refresh]);

  // Live connection with exponential backoff; polling fallback while disconnected.
  useEffect(() => {
    if (!token) return;
    const ctrl = new AbortController();
    let attempt = 0;
    let stopped = false;
    (async () => {
      while (!stopped) {
        try {
          await streamCardEvents(
            token,
            (event, data) => {
              if (event !== 'card') return;
              const next = (data as { card?: unknown }).card;
              if (isLoyaltyCard(next)) {
                attempt = 0;
                setLive(true);
                apply(next);
              }
            },
            ctrl.signal,
          );
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
        }
        setLive(false);
        if (stopped) return;
        attempt++;
        await new Promise((r) => setTimeout(r, Math.min(30_000, 1000 * 2 ** attempt)));
      }
    })();
    return () => {
      stopped = true;
      ctrl.abort();
    };
  }, [token, apply, handleUnauthorized]);

  useEffect(() => {
    if (!token) return;
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    const timer = window.setInterval(() => {
      if (!live && document.visibilityState === 'visible') void refresh();
    }, FALLBACK_POLL_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
      window.clearInterval(timer);
    };
  }, [token, live, refresh]);

  const create = useCallback(async () => {
    const t = await registerCard();
    setToken(t);
  }, []);

  const remove = useCallback(async () => {
    if (!token) return;
    await deleteMyCard(token);
    handleUnauthorized();
  }, [token, handleUnauthorized]);

  const clearMoment = useCallback(() => setMoment(null), []);

  return { phase, card, source, config, token, live, moment, clearMoment, create, remove, refresh };
}
