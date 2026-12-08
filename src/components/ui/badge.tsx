import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-slate-100 text-slate-700",
        published: "border-teal-100 bg-teal-50 text-teal-700",
        processing: "border-blue-100 bg-blue-50 text-blue-700",
        pending: "border-amber-100 bg-amber-50 text-amber-700",
        delayed: "border-orange-100 bg-orange-50 text-orange-800",
        missing: "border-rose-100 bg-rose-50 text-rose-700",
        info: "border-blue-100 bg-blue-50 text-blue-700",
        outline: "border-slate-200 bg-white text-slate-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
