interface BrandLogoProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Browns & Butter wordmark.
 * Replace with the official logo file (e.g. /public/logo.svg) once available —
 * all usages go through this component.
 */
export function BrandLogo({ tone = 'dark', size = 'md', className = '' }: BrandLogoProps) {
  const color = tone === 'dark' ? 'text-cocoa-800' : 'text-cream-100';
  const scale = size === 'sm' ? 'text-[13px] tracking-[0.28em]' : 'text-[17px] tracking-[0.32em]';
  return (
    <span
      className={`inline-flex items-baseline font-display font-semibold uppercase leading-none ${color} ${scale} ${className}`}
      role="img"
      aria-label="Browns & Butter"
    >
      <span aria-hidden>Browns</span>
      <span
        aria-hidden
        className={`mx-[0.35em] font-display text-[1.35em] font-medium italic normal-case tracking-normal ${tone === 'dark' ? 'text-[#a26a37]' : 'text-butter'}`}
      >
        &amp;
      </span>
      <span aria-hidden className="-mr-[0.32em]">
        Butter
      </span>
    </span>
  );
}
