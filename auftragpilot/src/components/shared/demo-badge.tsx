import { Badge } from "@/components/ui/badge";

export function DemoBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <Badge variant="warning" title="Demo-Datensatz – kein echter Kunde">
      Demo
    </Badge>
  );
}
