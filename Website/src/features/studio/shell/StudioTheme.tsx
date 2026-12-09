"use client";

import { useEffect, type ReactNode } from "react";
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
  useBrowserBarColor(palette);
  return (
    <StudioThemeFrame fontVariable={fontVariable} className={studioPaletteClass(palette)}>
      {children}
    </StudioThemeFrame>
  );
}

/**
 * Gives the browser bar (and the status bar of the installed app) the colour of
 * the top bar in the palette on screen. The colour is read from the tokens, so
 * Harbor needs no copy of its own.
 */
function useBrowserBarColor(palette: string) {
  useEffect(() => {
    const frame = document.querySelector<HTMLElement>(".theme-studio");
    const color = frame ? getComputedStyle(frame).getPropertyValue("--color-panel").trim() : "";
    if (!color) return;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.append(meta);
    }
    meta.content = color;
  }, [palette]);
}
