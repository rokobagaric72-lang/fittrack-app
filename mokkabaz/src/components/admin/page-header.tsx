export function PageHeader({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 text-[0.68rem] font-semibold tracking-[0.22em] text-caramel-600 uppercase">{eyebrow}</div>}
        <h1 className="font-display text-4xl leading-tight font-semibold">{title}</h1>
      </div>
      {children}
    </div>
  );
}
