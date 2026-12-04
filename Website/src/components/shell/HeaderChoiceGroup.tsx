import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One labelled set of choices in the top bar. The shade holds the name and
 * the choices together, so two groups beside each other stay distinct.
 */
export function HeaderChoiceGroup({ label, labelClassName, children }: { label: string; labelClassName?: string; children: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-card py-1 pr-1 pl-3">
      <span className={cn("pr-2 text-caption font-medium text-fg-subtle", labelClassName)}>{label}</span>
      {children}
    </div>
  );
}
