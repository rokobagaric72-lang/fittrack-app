import { Badge, type BadgeVariant } from "@/components/ui/badge";

export function StatusBadge<K extends string>({
  map,
  value,
  className,
}: {
  map: Record<K, { label: string; variant: BadgeVariant }>;
  value: K | string;
  className?: string;
}) {
  const entry = (map as Record<string, { label: string; variant: BadgeVariant }>)[value];
  return (
    <Badge variant={entry?.variant ?? "outline"} className={className}>
      {entry?.label ?? value}
    </Badge>
  );
}
