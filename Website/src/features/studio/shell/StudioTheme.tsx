"use client";

import type { ReactNode } from "react";
import { ThemeScope } from "@/components/ui/ThemeScope";
import { cn } from "@/lib/cn";
import { studioPaletteClass, useStudioPalette } from "../studioParams";

/** Studio's frame. Pass a palette class when the URL has already been read. */
export function StudioThemeFrame({ fontVariable, className, children }: { fontVariable: string; className?: string; children: ReactNode }) {
  return (
    <ThemeScope theme="studio" className={cn(fontVariable, "relative h-dvh overflow-clip font-sans", className)}>
      {children}
    </ThemeScope>
  );
}

/**
 * Studio's theme scope. The Color control sets the field for every Studio
 * page, including the header, rail, Stand Outs and any sheet opened from them.
 * Render it under Suspense: reading the color from the URL uses search params.
 */
export function StudioTheme({ fontVariable, children }: { fontVariable: string; children: ReactNode }) {
  const { palette } = useStudioPalette();
  return (
    <StudioThemeFrame fontVariable={fontVariable} className={studioPaletteClass(palette)}>
      {children}
    </StudioThemeFrame>
  );
}
