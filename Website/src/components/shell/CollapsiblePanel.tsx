"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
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
  /** Read by screen readers. */
  title: string;
  /** The title row's content. A close button is added beside it. */
  heading: ReactNode;
  onClose: () => void;
  /** The docked card's margins, corners and shade, which differ by design. */
  cardClassName: string;
  /** The page's `@standouts` route. Next.js expects it in the tree on every render, so it stays mounted, hidden, while it is not the view. */
  standOuts: ReactNode;
  /** The open view's content. */
  children: ReactNode;
}

/**
 * The side panel. From 1280px it is docked beside the page as a rounded card,
 * set apart by its shade and the space around it, never an edge. Below that
 * it opens as a sheet, so the page never narrows on a laptop or phone: from
 * the right on a tablet, from the bottom on a phone.
 *
 * The docked card is shown with CSS keyed to `data-panel` on `<html>`, which a
 * boot script sets before the first paint. Its width is reserved from the
 * server HTML on, and the content fills in once the page has hydrated.
 */
export function CollapsiblePanel({ view, docked, title, heading, onClose, cardClassName, standOuts, children }: CollapsiblePanelProps) {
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
      <aside
        id={SIDE_PANEL_ID}
        aria-label={title}
        className={cn(
          "relative z-20 hidden min-h-0 w-80 shrink-0 flex-col overflow-hidden xl:[html[data-panel]_&]:flex",
          cardClassName,
          // Shown from state too, so the card can take focus in the same commit that opens it.
          docked && view && "xl:flex",
        )}
      >
        {docked && view ? (
          <>
            <div ref={headingRef} tabIndex={-1} className="flex shrink-0 items-start gap-3 px-4 pt-4 pb-2 outline-none">
              <div className="min-w-0 flex-1">{heading}</div>
              <button
                type="button"
                aria-label={`Close ${title}`}
                onClick={closeAndReturn}
                className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-md text-name text-fg-muted hover:bg-raised hover:text-fg"
              >
                ×
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
          </>
        ) : null}
      </aside>

      <LazySheet
        open={sheetOpen}
        onOpenChange={(open) => (open ? undefined : onClose())}
        title={title}
        header={heading}
        side={sheetSide}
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
