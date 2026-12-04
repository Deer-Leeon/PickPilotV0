"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Theme = "classic" | "studio" | "broadcast";

const PortalContainer = createContext<HTMLElement | null>(null);

/**
 * Applies a design's token values (`.theme-<name>` in globals.css) to
 * everything inside it. Sheets and popovers opened from inside portal into
 * this element, so they keep the theme instead of falling back to the defaults.
 */
export function ThemeScope({ theme, className, children }: { theme: Theme; className?: string; children: ReactNode }) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setNode} className={cn(`theme-${theme}`, className)}>
      <PortalContainer.Provider value={node}>{children}</PortalContainer.Provider>
    </div>
  );
}

/** The element overlays should portal into. `undefined` means the document body. */
export function usePortalContainer(): HTMLElement | undefined {
  return useContext(PortalContainer) ?? undefined;
}
