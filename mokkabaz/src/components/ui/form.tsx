import { forwardRef } from "react";
import { cn } from "@/lib/cn";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-semibold text-coffee-800", className)} {...props} />;
}

const fieldBase =
  "w-full rounded-2xl border border-sand-300 bg-white/80 px-4 text-[16px] text-espresso-900 placeholder:text-coffee-800/40 transition focus:border-caramel-600 focus:bg-white focus:ring-4 focus:ring-gold-400/25 focus:outline-none disabled:opacity-60";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(fieldBase, "h-12", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldBase, "min-h-24 py-3", className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, ...props },
  ref,
) {
  return <select ref={ref} className={cn(fieldBase, "h-12 appearance-none bg-no-repeat pr-10", className)} {...props} />;
});

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-coffee-800/60">{hint}</p>}
    </div>
  );
}

export function Checkbox({
  id,
  name,
  children,
  defaultChecked,
  required,
}: {
  id: string;
  name: string;
  children: React.ReactNode;
  defaultChecked?: boolean;
  required?: boolean;
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm leading-snug text-coffee-800">
      <input
        id={id}
        name={name}
        type="checkbox"
        defaultChecked={defaultChecked}
        required={required}
        className="mt-0.5 h-5 w-5 shrink-0 rounded-md border-sand-400 accent-espresso-900"
      />
      <span>{children}</span>
    </label>
  );
}

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "error" | "success";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    info: "bg-cream-200 text-coffee-800 ring-sand-300",
    error: "bg-danger-600/10 text-danger-600 ring-danger-600/20",
    success: "bg-success-600/10 text-success-600 ring-success-600/20",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-2xl px-4 py-3 text-sm ring-1", tones[tone], className)}>
      {children}
    </div>
  );
}
