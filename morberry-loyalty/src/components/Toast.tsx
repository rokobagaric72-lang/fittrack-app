import { useEffect, useState } from 'react';
import { AcaiBowl } from './AcaiBowl';

interface ToastProps {
  id: number;
  title: string;
  body: string;
  tone?: 'default' | 'gold';
  onDone: () => void;
  durationMs?: number;
}

/** iOS-style notification banner. Announced to screen readers; dismissable by tap. */
export function Toast({ id, title, body, tone = 'default', onDone, durationMs = 5200 }: ToastProps) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setLeaving(false);
    const t1 = window.setTimeout(() => setLeaving(true), durationMs);
    const t2 = window.setTimeout(onDone, durationMs + 320);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [id, durationMs, onDone]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
      <button
        type="button"
        onClick={() => setLeaving(true)}
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-[22px] border px-3.5 py-3 text-left shadow-lift backdrop-blur-2xl ${
          tone === 'gold' ? 'border-champagne-300/70 bg-white/90' : 'border-white/80 bg-white/85'
        } ${leaving ? 'animate-toast-out' : 'animate-toast-in'}`}
      >
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${tone === 'gold' ? 'bg-gradient-to-br from-champagne-300 to-champagne-500' : 'bg-plum-600'}`}>
          <AcaiBowl className="h-8 w-8" />
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold leading-snug text-plum-900">{title}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-plum-700/80">{body}</span>
        </span>
      </button>
    </div>
  );
}
