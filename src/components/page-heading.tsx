import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";

export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 border-b border-slate-200/80 pb-7 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <div className="mb-2 flex items-center gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-sky-800">{eyebrow}</p>
          <Badge variant="info">DEMO</Badge>
        </div>
        <h1 className="text-[27px] font-semibold leading-tight tracking-[-0.035em] text-slate-950 sm:text-[34px]">{title}</h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600 sm:text-[15px]">{description}</p>
      </div>
      {children}
    </div>
  );
}
