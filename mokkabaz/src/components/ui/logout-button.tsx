import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/cn";

export function LogoutButton({ next = "/", className, children }: { next?: string; className?: string; children?: React.ReactNode }) {
  return (
    <form action={logoutAction}>
      <input type="hidden" name="next" value={next} />
      <button type="submit" className={cn("text-sm font-semibold underline-offset-4 hover:underline", className)}>
        {children ?? "Abmelden"}
      </button>
    </form>
  );
}
