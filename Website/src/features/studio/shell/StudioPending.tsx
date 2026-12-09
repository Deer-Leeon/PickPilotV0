"use client";

import { createContext, use, type ReactNode } from "react";
import { useNavigationPending, type NavigationPending } from "@/hooks/useNavigationPending";
import { cn } from "@/lib/cn";

const PendingContext = createContext<NavigationPending>({ href: null, slow: false });

/** Shares the page a tapped link is opening with the tab bar, the rail and the progress line. */
export function StudioPendingProvider({ children }: { children: ReactNode }) {
  return <PendingContext value={useNavigationPending()}>{children}</PendingContext>;
}

export function useStudioPending(): NavigationPending {
  return use(PendingContext);
}

/**
 * A thin line along the bottom of the top bar while the next page loads. The
 * page on screen stays until then, so this is what says the tap was heard.
 */
export function StudioNavProgress() {
  const { slow } = useStudioPending();
  return (
    <div
      role="progressbar"
      aria-label="Loading the page"
      aria-hidden={!slow}
      data-nav-progress={slow ? "" : undefined}
      className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden transition-opacity duration-150", slow ? "opacity-100" : "opacity-0")}
    >
      <span className="block h-full w-1/3 rounded-full bg-accent animate-nav-progress motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  );
}
