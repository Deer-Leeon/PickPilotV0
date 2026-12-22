"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHydrated } from "@/hooks/useHydrated";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { PANEL_ATTRIBUTE, PANEL_STORAGE_KEY, PANEL_STORAGE_VERSION } from "./panelBoot";

export type PanelView = "standOuts" | "slip";
/** What covers a resting list. Matchup can also show the standings over Stand Outs. */
export type PanelCover = PanelView | "standings";

interface PanelState {
  /** The docked panel's view. Saved, so it is as the user left it. */
  view: PanelView | null;
  /** The sheet's view below the docking width. Not saved: a sheet never opens by itself. */
  sheet: PanelView | null;
  /**
   * What covers the resting list. Null is the page default: top performers on
   * Players, Stand Outs on Matchup. Saved on its own, so closing it does not
   * close the card on any other page.
   */
  playersCover: PanelCover | null;
  /** Opens the view, swaps to it from the other one, or closes it when it is already open. */
  toggle: (view: PanelView, docked: boolean) => void;
  /** Shows this view. The one already open stays open. */
  select: (view: PanelView, docked: boolean) => void;
  /** Shows this cover over the resting list. Null is the page default: top performers on Players, Stand Outs on Matchup. */
  selectPlayersCover: (view: PanelCover | null) => void;
  close: () => void;
}

/** The side panel beside the page: Stand Outs or the research slip, or closed. Stand Outs on a first visit. */
export const usePanelStore = create<PanelState>()(
  persist(
    (set) => ({
      view: "standOuts",
      sheet: null,
      playersCover: null,
      toggle: (view, docked) =>
        set((state) => (docked ? { view: state.view === view ? null : view } : { sheet: state.sheet === view ? null : view })),
      select: (view, docked) => set(docked ? { view } : { view, sheet: view }),
      selectPlayersCover: (view) => set({ playersCover: view }),
      close: () => set({ view: null, sheet: null }),
    }),
    {
      name: PANEL_STORAGE_KEY,
      version: PANEL_STORAGE_VERSION,
      partialize: (state) => ({ view: state.view }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as { view?: PanelView | null };
        const view = saved.view === "slip" || saved.view === "standOuts" || saved.view === null ? saved.view : current.view;
        // Players always opens on the top performers, and Matchup on Stand Outs. A cover chosen earlier does not hide that on the next visit.
        return { ...current, view, playersCover: null };
      },
      migrate: (persisted, version) => {
        const saved = persisted as { view?: PanelView | null };
        if (version < PANEL_STORAGE_VERSION) return { view: saved.view === "slip" ? "slip" : "standOuts" };
        return saved;
      },
    },
  ),
);

/** False until the saved view has been read, so a closed panel is not drawn open for a frame. */
function usePanelPersistReady() {
  return useSyncExternalStore(
    (onChange) => usePanelStore.persist.onFinishHydration(onChange),
    () => usePanelStore.persist.hasHydrated(),
    () => false,
  );
}

/**
 * The panel as components should read it. It reports closed until the saved
 * view has been read, which is what the server rendered. From 1280px the
 * panel is docked; below that it is a sheet and stays closed until opened.
 */
export function usePanel() {
  const hydrated = useHydrated();
  const stored = usePanelPersistReady();
  const ready = hydrated && stored;
  const docked = useMediaQuery(MEDIA.xl);
  const saved = usePanelStore((state) => state.view);
  const sheet = usePanelStore((state) => state.sheet);
  const savedCover = usePanelStore((state) => state.playersCover);
  const toggle = usePanelStore((state) => state.toggle);
  const select = usePanelStore((state) => state.select);
  const selectPlayersCover = usePanelStore((state) => state.selectPlayersCover);
  const close = usePanelStore((state) => state.close);
  const chosen: PanelView = saved === "slip" ? "slip" : "standOuts";
  const view: PanelView | null = ready ? (docked ? saved === "slip" || saved === "standOuts" ? saved : null : sheet) : null;
  const playersCover: PanelCover | null =
    ready && (savedCover === "slip" || savedCover === "standOuts" || savedCover === "standings") ? savedCover : null;
  return {
    /** False until the saved view has been read. */
    ready,
    view,
    /** The choice kept for the header. A closed panel still reads as Stand Outs, so one of the two is always on. */
    chosen,
    /** The cover over the resting list. Closed until the save is read, and closed when nothing was saved. */
    playersCover,
    docked,
    toggle: (view: PanelView) => toggle(view, docked),
    select: (view: PanelView) => select(view, docked),
    selectPlayersCover,
    close,
  };
}

/** Keeps `data-panel` on `<html>` in step with the saved view, after the boot script set it for the first paint. Before paint, so a closed card never shows empty for a frame. */
export function usePanelAttribute() {
  const hydrated = useHydrated();
  const stored = usePanelPersistReady();
  const ready = hydrated && stored;
  const saved = usePanelStore((state) => state.view);
  useLayoutEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    if (saved) root.setAttribute(PANEL_ATTRIBUTE, saved);
    else root.removeAttribute(PANEL_ATTRIBUTE);
    return () => root.removeAttribute(PANEL_ATTRIBUTE);
  }, [ready, saved]);
}
