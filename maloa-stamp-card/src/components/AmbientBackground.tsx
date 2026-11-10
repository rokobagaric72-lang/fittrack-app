/** Tiefe Lagune mit weichen Lichtfeldern und einem kaum sichtbaren Monstera-Blatt. */
export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,#005654_0%,#003433_45%,#011716_100%)]" />
      <div className="float-glow absolute -left-[20%] top-[-10%] h-[60vmax] w-[60vmax] rounded-full bg-[#0a6b67]/35 blur-[110px]" />
      <div className="absolute -right-[25%] top-[35%] h-[55vmax] w-[55vmax] rounded-full bg-[#b3936d]/[0.10] blur-[120px]" />
      <div className="absolute bottom-[-25%] left-[10%] h-[50vmax] w-[50vmax] rounded-full bg-[#d8e2e2]/[0.07] blur-[120px]" />

      {/* Monstera-Silhouette */}
      <svg
        viewBox="0 0 200 200"
        className="absolute -right-24 -top-16 h-[28rem] w-[28rem] rotate-[24deg] text-foam opacity-[0.05] sm:h-[38rem] sm:w-[38rem]"
        fill="currentColor"
      >
        <path d="M100 190c-6-30-8-58-4-86C60 98 30 74 22 40c22-8 50-4 72 14-6-20-2-40 10-50 16 14 22 36 18 58 16-18 40-24 58-18-2 32-26 56-58 66-2 28 0 54 6 80Z" />
      </svg>
      <svg
        viewBox="0 0 200 200"
        className="absolute -bottom-32 -left-28 h-[26rem] w-[26rem] -rotate-[150deg] text-foam opacity-[0.035] sm:h-[34rem] sm:w-[34rem]"
        fill="currentColor"
      >
        <path d="M100 190c-6-30-8-58-4-86C60 98 30 74 22 40c22-8 50-4 72 14-6-20-2-40 10-50 16 14 22 36 18 58 16-18 40-24 58-18-2 32-26 56-58 66-2 28 0 54 6 80Z" />
      </svg>

      {/* feines Korn gegen Banding */}
      <div
        className="absolute inset-0 opacity-[0.06] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
