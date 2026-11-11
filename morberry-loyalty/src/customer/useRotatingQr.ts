import { useEffect, useState } from 'react';
import { fetchQr } from '../services/loyaltyService';

/** Short-lived signed member code; refreshed before it expires and whenever the page becomes visible. */
export function useRotatingQr(token: string | null, enabled: boolean, cardVersion: string) {
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!token || !enabled) {
      setCode(null);
      return;
    }
    let timer: number | undefined;
    let cancelled = false;
    const load = async () => {
      window.clearTimeout(timer);
      try {
        const { code: next, expiresAt } = await fetchQr(token);
        if (cancelled) return;
        setCode(next);
        setFailed(false);
        timer = window.setTimeout(load, Math.max(10_000, expiresAt - Date.now() - 30_000));
      } catch {
        if (cancelled) return;
        setFailed(true);
        timer = window.setTimeout(load, 15_000);
      }
    };
    void load();
    const onVisible = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // A new code after every confirmed change: a used code is never shown twice.
  }, [token, enabled, cardVersion]);

  return { code, failed };
}
