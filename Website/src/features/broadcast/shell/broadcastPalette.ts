"use client";

import { useEffect } from "react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useHydrated } from "@/hooks/useHydrated";

/** Broadcast Games colors. Original is the black field with amber, and is left out of the URL. */
export const BROADCAST_PALETTES = ["original", "relay", "booth"] as const;
export type BroadcastPalette = (typeof BROADCAST_PALETTES)[number];

export const BROADCAST_PALETTE_LABELS: Record<BroadcastPalette, string> = {
  original: "Original",
  relay: "Relay",
  booth: "Booth",
};

const BROADCAST_PALETTE_CLASS = {
  original: "broadcast-original",
  relay: "broadcast-relay",
  booth: "broadcast-booth",
} as const;

const BROADCAST_PALETTE_KEY = "pickpilot-broadcast-palette";
const broadcastPaletteParser = parseAsStringLiteral(["relay", "booth"] as const).withOptions({ history: "replace" });

/**
 * Broadcast's color. Original is the default and is left out of the URL.
 * A choice is remembered, so the next Broadcast page keeps it. Until the page
 * has hydrated, a remembered choice waits, so the server HTML stays on Original.
 */
export function useBroadcastPalette() {
  const [palette, setPalette] = useQueryState("palette", broadcastPaletteParser);
  const hydrated = useHydrated();
  const fromUrl: BroadcastPalette = palette ?? "original";
  useEffect(() => {
    if (!hydrated || fromUrl === "original") return;
    localStorage.setItem(BROADCAST_PALETTE_KEY, fromUrl);
  }, [hydrated, fromUrl]);
  const value = fromUrl !== "original" ? fromUrl : hydrated ? rememberedBroadcastPalette() : "original";
  const selectPalette = (next: BroadcastPalette) => {
    if (next === "original") localStorage.removeItem(BROADCAST_PALETTE_KEY);
    else localStorage.setItem(BROADCAST_PALETTE_KEY, next);
    void setPalette(next === "original" ? null : next);
  };
  return { palette: value, selectPalette };
}

/** The class for a Broadcast Games color, including Original's black field. */
export function broadcastPaletteClass(palette: BroadcastPalette): string {
  return BROADCAST_PALETTE_CLASS[palette];
}

/** Keeps the chosen color on a Games link. Original adds nothing. */
export function withBroadcastPalette(href: string, palette: BroadcastPalette): string {
  if (palette === "original") return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("palette", palette);
  return `${path}?${params.toString()}`;
}

/** The color last chosen, once the page is in the browser. The server stays on Original. */
export function rememberedBroadcastPalette(): BroadcastPalette {
  const stored = localStorage.getItem(BROADCAST_PALETTE_KEY);
  if (stored === "relay" || stored === "booth") return stored;
  return "original";
}
