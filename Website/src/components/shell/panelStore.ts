"use client";

import { useLayoutEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHydrated } from "@/hooks/useHydrated";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { PANEL_ATTRIBUTE, PANEL_STORAGE_KEY } from "./panelBoot";

export type PanelView = "standOuts" | "slip";

interface PanelState {
  /** The docked panel's view. Saved, so it is as the user left it. */
  view: PanelView | null;
  /** The sheet's view below the docking width. Not saved: a sheet never opens by itself. */
  sheet: PanelView | null;
  /** Opens the view, swaps to it from the other one, or closes it when it is already open. */
  toggle: (view: PanelView, docked: boolean) => void;
  close: () => void;
}

/** The side panel beside the page: Stand Outs or the research slip, or closed. Closed on a first visit. */
export const usePanelStore = create<PanelState>()(
  persist(
    (set) => ({
      view: null,
      sheet: null,
      toggle: (view, docked) =>
        set((state) => (docked ? { view: state.view === view ? null : view } : { sheet: state.sheet === view ? null : view })),
      close: () => set({ view: null, sheet: null }),
    }),
    { name: PANEL_STORAGE_KEY, version: 1, partialize: (state) => ({ view: state.view }) },
  ),
);

/**
 * The panel as components should read it. It reports closed until the page
 * has hydrated, which is what the server rendered. From 1280px the panel is
 * docked; below that it is a sheet.
 */
export function usePanel() {
  const hydrated = useHydrated();
  const docked = useMediaQuery(MEDIA.xl);
  const saved = usePanelStore((state) => state.view);
  const sheet = usePanelStore((state) => state.sheet);
  const toggle = usePanelStore((state) => state.toggle);
  const close = usePanelStore((state) => state.close);
  return {
    view: hydrated ? (docked ? saved : sheet) : null,
    docked,
    toggle: (view: PanelView) => toggle(view, docked),
    close,
  };
}

/** Keeps `data-panel` on `<html>` in step with the saved view, after the boot script set it for the first paint. Before paint, so a closed card never shows empty for a frame. */
export function usePanelAttribute() {
  const hydrated = useHydrated();
  const saved = usePanelStore((state) => state.view);
  useLayoutEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    if (saved) root.setAttribute(PANEL_ATTRIBUTE, saved);
    else root.removeAttribute(PANEL_ATTRIBUTE);
    return () => root.removeAttribute(PANEL_ATTRIBUTE);
  }, [hydrated, saved]);
}
