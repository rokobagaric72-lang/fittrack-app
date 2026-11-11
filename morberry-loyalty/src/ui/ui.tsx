/** Shared UI primitives for the staff and admin areas (same tokens as the customer card). */
import { Loader2, X } from 'lucide-react';
import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';

type Variant = 'primary' | 'dark' | 'gold' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-plum-500 text-white shadow-[0_12px_24px_-14px_rgba(108,59,155,0.9)] hover:bg-plum-600',
  dark: 'bg-plum-800 text-white shadow-[0_12px_24px_-14px_rgba(26,16,36,0.9)] hover:bg-plum-900',
  gold: 'bg-gradient-to-b from-champagne-300 to-champagne-400 text-plum-950 shadow-[0_12px_24px_-14px_rgba(184,146,74,0.9)] hover:from-champagne-200',
  secondary: 'bg-white text-plum-800 ring-1 ring-inset ring-plum-900/10 hover:bg-mist-50',
  ghost: 'text-plum-700 hover:bg-plum-900/[0.05]',
  danger: 'bg-white text-red-700 ring-1 ring-inset ring-red-700/25 hover:bg-red-50',
};
const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-[13px] rounded-[11px] gap-1.5',
  md: 'h-11 px-4 text-[14.5px] rounded-control gap-2',
  lg: 'h-[52px] px-5 text-[15.5px] rounded-control gap-2',
  xl: 'h-16 px-6 text-[18px] rounded-[18px] gap-2.5',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
}

export function Button({ variant = 'secondary', size = 'md', loading, block, className = '', children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex select-none items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${block ? 'w-full' : ''} ${className}`}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Panel({ children, className = '', as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' | 'article' }) {
  return <Tag className={`rounded-panel bg-white/90 shadow-soft ring-1 ring-plum-900/[0.06] ${className}`}>{children}</Tag>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-plum-600/80">{children}</h2>
      {action}
    </div>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
}
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, hint, className = '', id, ...rest }, ref) {
  const fid = id ?? `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <label htmlFor={fid} className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-plum-800">{label}</span>
      <input
        ref={ref}
        id={fid}
        {...rest}
        className="h-12 w-full rounded-control border-0 bg-white px-3.5 text-[15px] text-plum-900 shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)] outline-none transition placeholder:text-plum-700/35 focus:shadow-[inset_0_0_0_2px_#6c3b9b]"
      />
      {hint && <span className="mt-1.5 block text-[12px] leading-snug text-plum-700/60">{hint}</span>}
    </label>
  );
});

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'plum' | 'gold' | 'green' | 'red' }) {
  const tones = {
    neutral: 'bg-plum-900/[0.06] text-plum-800',
    plum: 'bg-plum-500/10 text-plum-600',
    gold: 'bg-champagne-200/70 text-champagne-500',
    green: 'bg-emerald-600/10 text-emerald-700',
    red: 'bg-red-600/10 text-red-700',
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Spinner({ label = 'Lädt …' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[14px] text-plum-700/60" role="status">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {label}
    </div>
  );
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  const tones = {
    error: 'bg-red-50 text-red-800 ring-red-700/15',
    info: 'bg-mist-100 text-plum-800 ring-plum-900/10',
    success: 'bg-emerald-50 text-emerald-800 ring-emerald-700/15',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-control px-3.5 py-3 text-[14px] leading-snug ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </div>
  );
}

/** Native <dialog>: focus trap, Esc and backdrop for free. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} className="w-[min(92vw,440px)] rounded-panel border-0 bg-ivory p-0 text-plum-900 shadow-lift">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-[22px] font-bold leading-tight">{title}</h2>
          <button type="button" onClick={onClose} className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-plum-700/60 hover:bg-plum-900/5" aria-label="Schließen">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </dialog>
  );
}

/* ---------- formatting ---------- */
const dtf = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const formatDateTime = (iso: string | null | undefined) => (iso ? dtf.format(new Date(iso)) : '–');

export function timeAgo(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return '–';
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 5) return 'gerade eben';
  if (s < 60) return `vor ${s} s`;
  if (s < 3600) return `vor ${Math.round(s / 60)} min`;
  if (s < 86400) return `vor ${Math.round(s / 3600)} h`;
  return formatDateTime(iso);
}

export const METHOD_LABEL: Record<string, string> = {
  qr: 'QR-Scan',
  wallet_qr: 'Wallet-Scan',
  manual: 'Nummer eingegeben',
  welcome: 'Willkommen',
  staff: 'Team',
  legacy: 'Import',
};
