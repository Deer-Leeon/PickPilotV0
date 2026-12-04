"use client";

import type { ReactNode } from "react";
import { ThemeScope } from "@/components/ui/ThemeScope";
import { cn } from "@/lib/cn";
import { broadcastPaletteClass, useBroadcastPalette } from "./broadcastPalette";

/** Broadcast's frame. Pass a palette class when the URL has already been read. */
export function BroadcastThemeFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ThemeScope theme="broadcast" className={cn("relative h-dvh overflow-clip font-sans", className)}>
      {children}
    </ThemeScope>
  );
}

/**
 * Broadcast's theme scope. The color covers every page, the rail, Stand Outs,
 * and any sheet opened from them. Render it under Suspense: reading the color
 * from the URL uses search params.
 */
export function BroadcastTheme({ children }: { children: ReactNode }) {
  const { palette } = useBroadcastPalette();
  return <BroadcastThemeFrame className={broadcastPaletteClass(palette)}>{children}</BroadcastThemeFrame>;
}
