import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-[-0.005em] [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-black/10 text-foreground",
        muted: "border-transparent bg-black/[0.05] text-[#6e6e73]",
        accent: "border-transparent bg-[#30b0c7]/12 text-[#0f6f80]",
        success: "border-transparent bg-[#30c158]/14 text-[#16773a]",
        warning: "border-transparent bg-[#ff9500]/15 text-[#a35a00]",
        danger: "border-transparent bg-[#ff3b30]/12 text-[#c4150b]",
        info: "border-transparent bg-[#0a84ff]/12 text-[#0058b0]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
