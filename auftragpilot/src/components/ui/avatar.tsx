import { cn } from "@/lib/utils";

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

const GRADIENTS = [
  "from-[#5ac8fa] to-[#0a84ff]",
  "from-[#ffcc00] to-[#ff9500]",
  "from-[#ff6482] to-[#ff2d55]",
  "from-[#7dd87d] to-[#30c158]",
  "from-[#bf5af2] to-[#5856d6]",
  "from-[#64d2ff] to-[#30b0c7]",
];

function Avatar({ name, className }: { name: string | null | undefined; className?: string }) {
  const seed = [...(name ?? "?")].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[12px] font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]",
        GRADIENTS[seed % GRADIENTS.length],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export { Avatar };
