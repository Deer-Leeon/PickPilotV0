"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import type { BottomSheetSize } from "@/components/ui/BottomSheet";
import { LazySheet } from "@/components/ui/LazySheet";
import { useHydrated } from "@/hooks/useHydrated";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { useSheetSide } from "@/hooks/useSheetSide";
import { cn } from "@/lib/cn";
import type { PanelView } from "./panelStore";

/**
 * Buttons that open the panel carry `data-panel-trigger="<view>"`, so closing
 * it can hand focus back to the button that opened it.
 */
const PANEL_TRIGGER = "data-panel-trigger";

/** The docked card's id, for the buttons' `aria-controls`. Only one design's frame is ever on screen. */
export const SIDE_PANEL_ID = "side-panel";

interface CollapsiblePanelProps {
  /** What is open, or null when the panel is closed. */
  view: PanelView | null;
  /** Docked beside the page (from 1280px) or a sheet over it. */
  docked: boolean;
  /** False for a page that only ever shows the panel as a sheet (Studio's map): no column is kept for the card. */
  dockable?: boolean;
  /** Read by screen readers. */
  title: string;
  /** The title row's content. A close button is added beside it. */
  heading: ReactNode;
  /** A full-width bar at the top of the card, the same width as the panel. */
  lead?: ReactNode;
  onClose: () => void;
  /** The docked card can be dismissed. Studio keeps one view on screen, so it leaves this off. */
  closable?: boolean;
  /** The room kept for the docked card, open or not, so the page does not move. */
  slotClassName: string;
  /** The docked card's corners and shade, which differ by design. */
  cardClassName: string;
  /** On a phone with the grab-handle sheet: its title row in place of `lead` and `heading`, the line under it, and its height. */
  sheetTitleRow?: ReactNode;
  sheetDescription?: ReactNode;
  sheetSize?: BottomSheetSize;
  /** The page's `@standouts` route. Next.js expects it in the tree on every render, so it stays mounted, hidden, while it is not the view. */
  standOuts: ReactNode;
  /** The open view's content. */
  children: ReactNode;
}

/**
 * The side panel. From 1280px its column is always there under the top bar,
 * open or not, so the page keeps one width. Opening it fades the card into
 * that room. Below 1280px it is a sheet, and the page does not narrow: from
 * the right on a tablet, from the bottom on a phone.
 */
export function CollapsiblePanel({
  view,
  docked,
  dockable = true,
  title,
  heading,
  lead,
  onClose,
  closable = true,
  slotClassName,
  cardClassName,
  sheetTitleRow,
  sheetDescription,
  sheetSize,
  standOuts,
  children,
}: CollapsiblePanelProps) {
  const headingRef = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const previous = useRef<string | null | undefined>(undefined);
  const lastOpen = useRef<string | null>(null);
  const sheetOpen = !docked && view !== null;
  const sheetSide = useSheetSide("right");

  // Focus follows the user's own opening, not the panel restored on load.
  useEffect(() => {
    if (!hydrated) return;
    const was = previous.current;
    previous.current = view;
    if (view) lastOpen.current = view;
    if (was === undefined || !docked) return;
    if (view && view !== was) headingRef.current?.focus();
  }, [hydrated, view, docked]);

  // On a phone the sheet covers the page, so it steps aside before the spot is lit.
  useLocateStandOut(() => {
    if (!docked) onClose();
  });

  const focusTrigger = () => {
    const triggers = document.querySelectorAll<HTMLElement>(`[${PANEL_TRIGGER}="${lastOpen.current}"]`);
    [...triggers].find((trigger) => trigger.offsetParent !== null)?.focus();
  };

  const closeAndReturn = () => {
    onClose();
    focusTrigger();
  };

  // A stand-out that links somewhere has done its job once it is followed.
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("a")) onClose();
  };

  return (
    <>
      {dockable ? (
        <aside
          id={SIDE_PANEL_ID}
          aria-label={title}
          aria-hidden={view ? undefined : true}
          className={cn("relative z-20 hidden min-h-0 w-80 shrink-0 flex-col xl:flex", slotClassName)}
        >
          {docked && view ? (
            <div className={cn("flex min-h-0 flex-1 flex-col overflow-hidden motion-safe:animate-panel-in", cardClassName)}>
              {lead}
              <div key={view} className="flex min-h-0 flex-1 flex-col overflow-hidden motion-safe:animate-section-fade">
                <div ref={headingRef} tabIndex={-1} className="flex shrink-0 items-start gap-3 px-4 pt-4 pb-2 outline-none">
                  <div className="min-w-0 flex-1">{heading}</div>
                  {closable ? (
                    <button
                      type="button"
                      aria-label={`Close ${title}`}
                      onClick={closeAndReturn}
                      className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-name text-fg-muted hover:bg-raised hover:text-fg"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
              </div>
            </div>
          ) : null}
        </aside>
      ) : null}

      <LazySheet
        open={sheetOpen}
        onOpenChange={(open) => (open ? undefined : onClose())}
        title={title}
        header={
          lead ? (
            <>
              {lead}
              {heading}
            </>
          ) : (
            heading
          )
        }
        side={sheetSide}
        titleRow={sheetTitleRow}
        description={sheetDescription}
        size={sheetSize}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          focusTrigger();
        }}
      >
        <div className="flex flex-1 flex-col" onClick={closeOnLink}>
          {children}
        </div>
      </LazySheet>
      {view === "standOuts" ? null : <div hidden>{standOuts}</div>}
    </>
  );
}
