import { BrandLogo } from './BrandLogo';

export function Footer({ previewMode }: { previewMode: boolean }) {
  return (
    <footer className="flex flex-col items-center gap-3 pb-2 text-center">
      <BrandLogo size="sm" className="opacity-60" />
      <p className="max-w-[20rem] text-[12px] leading-relaxed text-cocoa-600/60">
        Stempel vergibt das Browns &amp; Butter Team im Store. Ein Stempel pro Cookie-Kauf.
      </p>
      {previewMode && (
        <p className="rounded-full bg-white/40 px-3 py-1 text-[11px] font-medium text-cocoa-600/70 ring-1 ring-inset ring-white/60">
          Vorschaumodus – nicht mit dem Prämien-Server verbunden
        </p>
      )}
      <p className="text-[11px] text-cocoa-600/45">© {new Date().getFullYear()} Browns &amp; Butter</p>
    </footer>
  );
}
