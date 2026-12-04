"use client";

import { useEffect } from "react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useHydrated } from "@/hooks/useHydrated";

/** Classic colors. Original is Classic as it stands and is left out of the URL. */
export const CLASSIC_PALETTES = ["original", "harbor", "stone"] as const;
export type ClassicPalette = (typeof CLASSIC_PALETTES)[number];

export const CLASSIC_PALETTE_LABELS: Record<ClassicPalette, string> = {
  original: "Original",
  harbor: "Harbor",
  stone: "Stone",
};

const CLASSIC_PALETTE_CLASS = {
  harbor: "classic-harbor",
  stone: "classic-stone",
} as const;

const CLASSIC_PALETTE_KEY = "pickpilot-classic-palette";
const classicPaletteParser = parseAsStringLiteral(["harbor", "stone"] as const).withOptions({ history: "replace" });

/**
 * Classic's color. Original is the default and is left out of the URL.
 * A choice is remembered, so the next Classic page keeps it.
 */
export function useClassicPalette() {
  const [palette, setPalette] = useQueryState("palette", classicPaletteParser);
  const hydrated = useHydrated();
  const fromUrl: ClassicPalette = palette ?? "original";
  useEffect(() => {
    if (!hydrated || fromUrl === "original") return;
    localStorage.setItem(CLASSIC_PALETTE_KEY, fromUrl);
  }, [hydrated, fromUrl]);
  const value = fromUrl !== "original" ? fromUrl : hydrated ? rememberedClassicPalette() : "original";
  const selectPalette = (next: ClassicPalette) => {
    if (next === "original") localStorage.removeItem(CLASSIC_PALETTE_KEY);
    else localStorage.setItem(CLASSIC_PALETTE_KEY, next);
    void setPalette(next === "original" ? null : next);
  };
  return { palette: value, selectPalette };
}

/** The class for a Classic color. Original adds nothing. */
export function classicPaletteClass(palette: ClassicPalette): string | undefined {
  if (palette === "original") return undefined;
  return CLASSIC_PALETTE_CLASS[palette];
}

/** Keeps the chosen color on a Classic link. Original adds nothing. */
export function withClassicPalette(href: string, palette: ClassicPalette): string {
  if (palette === "original") return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("palette", palette);
  return `${path}?${params.toString()}`;
}

/** The color last chosen, once the page is in the browser. The server stays on Original. */
export function rememberedClassicPalette(): ClassicPalette {
  const stored = localStorage.getItem(CLASSIC_PALETTE_KEY);
  if (stored === "harbor" || stored === "stone") return stored;
  return "original";
}
