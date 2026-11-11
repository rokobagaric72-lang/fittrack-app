import { CameraOff, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: { new (opts: { formats: string[] }): BarcodeDetectorLike; getSupportedFormats?: () => Promise<string[]> };
  }
}

type State = 'starting' | 'scanning' | 'denied' | 'unavailable';

/**
 * Full-screen QR scanner. Uses the native BarcodeDetector where available (Chrome/Android),
 * otherwise decodes video frames with jsQR (Safari/iOS). The decoder is loaded only here.
 */
export function Scanner({ onResult, onClose }: { onResult: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<State>('starting');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let done = false;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState('unavailable');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      } catch {
        setState('denied');
        return;
      }
      if (done || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      setState('scanning');

      let detector: BarcodeDetectorLike | null = null;
      try {
        const formats = (await window.BarcodeDetector?.getSupportedFormats?.()) ?? [];
        if (window.BarcodeDetector && formats.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      } catch {
        detector = null;
      }
      const jsQR = detector ? null : (await import('jsqr')).default;

      const tick = async () => {
        if (done || !video.current || video.current.readyState < 2) {
          timer = window.setTimeout(tick, 120);
          return;
        }
        let value: string | null = null;
        if (detector) {
          const found = await detector.detect(video.current).catch(() => []);
          value = found[0]?.rawValue ?? null;
        } else if (jsQR && ctx) {
          const v = video.current;
          const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
          canvas.width = Math.round(v.videoWidth * scale);
          canvas.height = Math.round(v.videoHeight * scale);
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          value = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })?.data ?? null;
        }
        if (value && !done) {
          done = true;
          try {
            navigator.vibrate?.(30);
          } catch {
            /* unsupported */
          }
          onResult(value);
          return;
        }
        timer = window.setTimeout(tick, 120);
      };
      void tick();
    })();

    return () => {
      done = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="QR-Code scannen">
      <video ref={video} className="absolute inset-0 h-full w-full object-cover" playsInline muted />
      <div className="relative flex items-center justify-between px-4" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
        <p className="text-[15px] font-semibold drop-shadow">Karte scannen</p>
        <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur-md" aria-label="Scanner schließen">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative flex flex-1 items-center justify-center">
        {state === 'scanning' || state === 'starting' ? (
          <div className="relative h-[min(68vw,300px)] w-[min(68vw,300px)] rounded-[28px] shadow-[0_0_0_100vmax_rgba(0,0,0,0.45)]">
            {['left-0 top-0 border-l-4 border-t-4 rounded-tl-[28px]', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-[28px]', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-[28px]', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-[28px]'].map((c) => (
              <span key={c} className={`absolute h-12 w-12 border-white ${c}`} />
            ))}
          </div>
        ) : (
          <div className="mx-6 max-w-sm rounded-panel bg-white/10 p-6 text-center backdrop-blur-xl">
            <CameraOff className="mx-auto h-8 w-8" aria-hidden />
            <p className="mt-3 text-[16px] font-semibold">{state === 'denied' ? 'Kein Kamerazugriff' : 'Kamera nicht verfügbar'}</p>
            <p className="mt-1.5 text-[14px] leading-snug text-white/75">
              {state === 'denied' ? 'Bitte erlaube den Kamerazugriff in den Browser-Einstellungen. Alternativ kannst du die Mitgliedsnummer eingeben.' : 'Bitte gib die Mitgliedsnummer von der Karte ein.'}
            </p>
          </div>
        )}
      </div>

      <p className="relative px-6 pb-8 text-center text-[14px] text-white/85" style={{ paddingBottom: 'max(32px, env(safe-area-inset-bottom))' }}>
        QR-Code der Kundenkarte oder des Wallet-Passes in den Rahmen halten.
      </p>
    </div>
  );
}
