import { BrandLogo } from './BrandLogo';

export function Footer({ previewMode }: { previewMode: boolean }) {
  return (
    <footer className="flex flex-col items-center gap-3 pb-2 text-center">
      <BrandLogo size="sm" className="opacity-60" />
      <p className="max-w-[20rem] text-[12px] leading-relaxed text-cocoa-600/60">
        Stamps are added in store by the Browns &amp; Butter team. One stamp per cookie purchase.
      </p>
      {previewMode && (
        <p className="rounded-full bg-white/40 px-3 py-1 text-[11px] font-medium text-cocoa-600/70 ring-1 ring-inset ring-white/60">
          Preview mode — not connected to the rewards server
        </p>
      )}
      <p className="text-[11px] text-cocoa-600/45">© {new Date().getFullYear()} Browns &amp; Butter</p>
    </footer>
  );
}
