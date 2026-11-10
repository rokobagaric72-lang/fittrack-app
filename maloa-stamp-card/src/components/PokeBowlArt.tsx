/** Reduzierte Poké-Bowl in Draufsicht – ruhig, hochwertig, ohne Kitsch. */
export function PokeBowlArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="bowl-rim" cx="38%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f5ecdd" />
          <stop offset="100%" stopColor="#d9cbb3" />
        </radialGradient>
        <radialGradient id="bowl-rice" cx="45%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="100%" stopColor="#efe6d6" />
        </radialGradient>
        <linearGradient id="salmon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffb39b" />
          <stop offset="100%" stopColor="#f07a5a" />
        </linearGradient>
        <linearGradient id="avo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d4ebb5" />
          <stop offset="100%" stopColor="#8fbf7c" />
        </linearGradient>
      </defs>

      <circle cx="60" cy="62" r="52" fill="#000" opacity="0.25" />
      <circle cx="60" cy="58" r="52" fill="url(#bowl-rim)" />
      <circle cx="60" cy="58" r="43" fill="url(#bowl-rice)" />

      {/* Lachs */}
      <g fill="url(#salmon)">
        <rect x="30" y="30" width="13" height="13" rx="3.5" transform="rotate(-12 36 36)" />
        <rect x="44" y="24" width="13" height="13" rx="3.5" transform="rotate(8 50 30)" />
        <rect x="36" y="44" width="13" height="13" rx="3.5" transform="rotate(20 42 50)" />
        <rect x="24" y="46" width="11" height="11" rx="3" transform="rotate(-4 30 52)" />
      </g>

      {/* Avocado-Fächer */}
      <g fill="url(#avo)" stroke="#6f9f5f" strokeWidth="0.6">
        <path d="M68 26c10 1 18 8 20 18-6-6-13-9-21-9Z" />
        <path d="M66 33c9 2 16 9 17 18-6-5-12-8-19-9Z" />
        <path d="M63 40c8 3 13 9 14 17-5-5-10-7-16-8Z" />
      </g>

      {/* Edamame */}
      <g fill="#7fbf95">
        <circle cx="76" cy="70" r="4" />
        <circle cx="84" cy="64" r="4" />
        <circle cx="82" cy="75" r="4" />
        <circle cx="90" cy="70" r="3.6" />
        <circle cx="74" cy="80" r="3.6" />
      </g>

      {/* Mango / Gurke reduziert auf Sand- und Foam-Töne */}
      <g fill="#f3d9a4">
        <rect x="40" y="70" width="9" height="9" rx="2.4" />
        <rect x="50" y="76" width="9" height="9" rx="2.4" />
        <rect x="42" y="82" width="8" height="8" rx="2.2" />
      </g>

      {/* Nori-Streifen & Sesam */}
      <path d="M56 50c6 4 10 10 12 18" stroke="#12312d" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.85" />
      <g fill="#20302c" opacity="0.6">
        <ellipse cx="52" cy="62" rx="0.9" ry="0.5" />
        <ellipse cx="62" cy="58" rx="0.9" ry="0.5" transform="rotate(30 62 58)" />
        <ellipse cx="58" cy="68" rx="0.9" ry="0.5" />
        <ellipse cx="66" cy="74" rx="0.9" ry="0.5" transform="rotate(-20 66 74)" />
      </g>

      {/* Glanz auf dem Rand */}
      <path d="M22 40a44 44 0 0 1 30-26" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  );
}
