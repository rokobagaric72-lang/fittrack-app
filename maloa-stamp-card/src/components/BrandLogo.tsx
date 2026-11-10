interface BrandLogoProps {
  size?: 'sm' | 'lg';
  className?: string;
}

/** Bildmarke: stilisierte Bowl mit aufgehendem Blatt. */
export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <path d="M7 21.5h26a13 13 0 0 1-26 0Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M20 19.2c-4.6-2.7-5.6-8.6-2.4-13.2 4.8 2.2 6.4 8.4 2.4 13.2Z" fill="currentColor" opacity="0.9" />
      <path d="M21.5 19.4c1.2-3.8 4.8-5.9 8.8-5.2-.9 3.9-4.5 6.1-8.8 5.2Z" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

/** MA'LOA Wortmarke inkl. Unterzeile. */
export function BrandLogo({ size = 'lg', className = '' }: BrandLogoProps) {
  const isLg = size === 'lg';
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} aria-label="MA’LOA Hawaiian Poké Bowl" role="img">
      <BrandMark className={isLg ? 'h-9 w-9 text-foam' : 'h-6 w-6 text-foam'} />
      <div className="flex flex-col leading-none" aria-hidden="true">
        <span
          className={`font-bold text-sand ${isLg ? 'text-[1.35rem] tracking-[0.26em]' : 'text-[0.95rem] tracking-[0.24em]'}`}
        >
          MA’LOA
        </span>
        <span
          className={`mt-1 font-medium uppercase text-sand/55 ${isLg ? 'text-[0.56rem] tracking-[0.34em]' : 'text-[0.45rem] tracking-[0.3em]'}`}
        >
          Hawaiian Poké Bowl
        </span>
      </div>
    </div>
  );
}
