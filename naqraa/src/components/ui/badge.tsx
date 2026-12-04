import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap [&_svg]:size-3", {
  variants: {
    variant: {
      default: "bg-secondary text-secondary-foreground",
      primary: "bg-accent text-accent-foreground",
      success: "bg-teal-soft text-teal",
      warning: "bg-warning-soft text-warning",
      destructive: "bg-destructive-soft text-destructive",
      outline: "border text-muted-foreground",
      demo: "bg-warning-soft text-warning uppercase tracking-wide",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
