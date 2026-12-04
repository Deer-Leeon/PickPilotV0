"use client";

import type { ReactNode } from "react";
import { ThemeScope } from "@/components/ui/ThemeScope";
import { cn } from "@/lib/cn";
import { classicPaletteClass, useClassicPalette } from "./classicPalette";

/** Classic's frame. Pass a palette class when the URL has already been read. */
export function ClassicThemeFrame({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <ThemeScope theme="classic" className={cn("relative h-dvh overflow-clip", className)}>
      {children}
    </ThemeScope>
  );
}

/**
 * Classic's theme scope. The Color control sets the field for every Classic
 * page, including the header, rail, Stand Outs and any sheet opened from them.
 * Render it under Suspense: reading the color from the URL uses search params.
 */
export function ClassicTheme({ children }: { children: ReactNode }) {
  const { palette } = useClassicPalette();
  return <ClassicThemeFrame className={classicPaletteClass(palette)}>{children}</ClassicThemeFrame>;
}
