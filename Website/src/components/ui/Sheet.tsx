"use client";

import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { cn } from "@/lib/cn";
import { BottomSheet, type BottomSheetSize } from "./BottomSheet";
import { usePhoneLook } from "./phoneLook";
import { usePortalContainer } from "./ThemeScope";

type Side = "right" | "left" | "bottom";

const SIDES: Record<Side, string> = {
  right: "inset-y-0 right-0 w-full max-w-sm animate-sheet-right",
  left: "inset-y-0 left-0 w-full max-w-sm animate-sheet-left",
  // As tall as its content, up to most of the screen. The corners clip the header's shade.
  bottom: "inset-x-0 bottom-0 max-h-[85dvh] overflow-hidden rounded-t-2xl animate-sheet-up",
};

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Read by screen readers. Shown as the heading unless `header` is given. */
  title: string;
  side?: Side;
  /** Replaces the default heading row. The close button is always present. */
  header?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Where focus goes once the sheet has closed. Opened without a trigger, it otherwise falls back to the page. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Runs before Escape closes the sheet. Preventing it keeps the sheet open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** A selector for what takes focus when it opens. */
  initialFocus?: string;
  /** The rest only apply to the bottom sheet with a grab handle (`BottomSheet`). */
  size?: BottomSheetSize;
  description?: ReactNode;
  /** Replaces `header` in its title row. */
  titleRow?: ReactNode;
  /** Sits under the title and stays put while the body scrolls. The bottom sheet only. */
  banner?: ReactNode;
  /** Sits under the body and stays put while it scrolls. The bottom sheet only. */
  footer?: ReactNode;
}

/**
 * A panel that slides over the page: the research slip, Stand Outs, the
 * filter drawer and the roster picker below their docking widths. Focus is
 * trapped and Escape closes it. Every sheet picks its side with
 * `useSheetSide`, so it rises from the bottom on a phone. Inside the
 * `studio` look, the bottom side is a `BottomSheet`.
 */
export function Sheet(props: SheetProps) {
  const look = usePhoneLook();
  const { side = "right", header, titleRow, ...rest } = props;
  if (side === "bottom" && look === "studio") return <BottomSheet {...rest} titleRow={titleRow ?? header} />;
  return <PlainSheet {...props} />;
}

function PlainSheet({ open, onOpenChange, title, side = "right", header, children, className, initialFocus, onCloseAutoFocus, onEscapeKeyDown }: SheetProps) {
  const container = usePortalContainer();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-scrim backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            const target = initialFocus && event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelector<HTMLElement>(initialFocus) : null;
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={onEscapeKeyDown}
          className={cn("fixed z-50 flex flex-col bg-panel shadow-2xl outline-none", SIDES[side], className)}
        >
          {/* No edge or title line: the dimmed page and the shadow set the sheet apart. */}
          <div className="flex shrink-0 items-center justify-between gap-3 bg-card px-4 py-3">
            {header ? (
              <>
                <Dialog.Title className="sr-only">{title}</Dialog.Title>
                <div className="min-w-0 flex-1">{header}</div>
              </>
            ) : (
              <Dialog.Title className="text-xs font-bold uppercase tracking-wider text-fg">{title}</Dialog.Title>
            )}
            <Dialog.Close className="shrink-0 rounded-md px-1.5 py-1 text-xs text-fg-muted transition hover:text-fg">
              Close ×
            </Dialog.Close>
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-safe">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
