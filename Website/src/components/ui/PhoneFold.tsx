import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Below 640px the content folds under a toggle; from 640px it is always open.
 * The toggle is a checkbox, so it opens before the page's scripts attach.
 */
export function PhoneFold({
  openLabel,
  closeLabel,
  children,
  className,
}: {
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div data-phone-fold="" className={cn("group/fold", className)}>
      <label className="relative inline-flex rounded-md bg-raised px-3 py-1.5 text-label font-medium text-fg-muted select-none active:bg-tint max-sm:tap-target sm:hidden">
        <input type="checkbox" data-fold="" className="absolute inset-0 cursor-pointer appearance-none rounded-md" />
        <span className="pointer-events-none group-has-[[data-fold]:checked]/fold:hidden">{openLabel}</span>
        <span className="pointer-events-none hidden group-has-[[data-fold]:checked]/fold:inline">{closeLabel}</span>
      </label>
      <div className="max-sm:mt-3 max-sm:hidden max-sm:group-has-[[data-fold]:checked]/fold:block">{children}</div>
    </div>
  );
}
