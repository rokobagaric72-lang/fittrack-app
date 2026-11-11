interface BrandLogoProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Morberry wordmark, rebuilt in type after the brand's logo ("Mor" + "BERRY").
 * Replace with the official logo file once available — all usages go through this component.
 */
export function BrandLogo({ tone = 'dark', size = 'md', className = '' }: BrandLogoProps) {
  const scale = size === 'sm' ? 'text-[19px]' : 'text-[30px]';
  return (
    <span role="img" aria-label="Morberry" className={`inline-flex items-baseline font-logo leading-none tracking-[0.01em] ${scale} ${className}`}>
      <span aria-hidden className={tone === 'dark' ? 'text-plum-500' : 'logo-mor-light'}>
        Mor
      </span>
      <span aria-hidden className={`ml-[0.06em] ${tone === 'dark' ? 'text-plum-300' : 'text-lilac'}`}>
        BERRY
      </span>
    </span>
  );
}
