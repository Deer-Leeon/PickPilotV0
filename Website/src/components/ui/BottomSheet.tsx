"use client";

import type { ReactNode } from "react";
import { Dialog } from "radix-ui";
import { useSheetDrag } from "@/hooks/useSheetDrag";
import { cn } from "@/lib/cn";
import { CloseButton } from "./CloseButton";
import { usePortalContainer } from "./ThemeScope";

export type BottomSheetSize = "fit" | "tall" | "full";

const SIZES: Record<BottomSheetSize, string> = {
  fit: "max-h-[90dvh]",
  tall: "h-[90dvh]",
  full: "h-dvh",
};

export interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The sheet's name. Shown in the title row unless `titleRow` replaces it, and always read by screen readers. */
  title: string;
  /** Replaces the title in the title row, such as a switch between two panels. The close button stays. */
  titleRow?: ReactNode;
  /** A line under the title row that tells what the sheet is for. */
  description?: ReactNode;
  /** `fit` is as tall as its content, `tall` always most of the screen, `full` fills it. */
  size?: BottomSheetSize;
  children: ReactNode;
  className?: string;
  /** A selector for what takes focus when it opens. Otherwise the first control. */
  initialFocus?: string;
  /** Sits under the title and stays put while the body scrolls, such as the date menu's jumps. */
  banner?: ReactNode;
  /** Sits under the body and stays put while it scrolls, such as a Done button. */
  footer?: ReactNode;
  /** Where focus goes once the sheet has closed. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Runs before Escape closes the sheet. Preventing it keeps the sheet open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
}

/**
 * The phone sheet in Studio: rises from the bottom with a grab handle, one
 * title row with a 44px close button, and swipes down to close
 * (`useSheetDrag`); the × and Escape slide it back down. Focus is trapped. `Sheet` opens
 * this for its bottom side wherever `PhoneLookProvider` sets `studio`.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  titleRow,
  description,
  size = "fit",
  children,
  className,
  initialFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  banner,
  footer,
}: BottomSheetProps) {
  const container = usePortalContainer();
  const { sheet, overlay, body, zone } = useSheetDrag(open, () => onOpenChange(false));
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay ref={overlay} className="fixed inset-0 z-40 animate-fade-in bg-scrim backdrop-blur-[2px] [&[data-state=closed]:not([data-dragged])]:animate-fade-out" />
        <Dialog.Content
          ref={sheet}
          {...(description ? {} : { "aria-describedby": undefined })}
          onOpenAutoFocus={(event) => {
            const target = initialFocus ? sheet.current?.querySelector<HTMLElement>(initialFocus) : null;
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={onEscapeKeyDown}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 flex flex-col overflow-hidden rounded-t-2xl bg-panel shadow-2xl outline-none animate-sheet-up",
            // Closing slides it back down, unless a swipe has already taken it away.
            "[&[data-state=closed]:not([data-dragged])]:animate-sheet-down",
            SIZES[size],
            className,
          )}
        >
          {/* The handle and title row drag the sheet; no edge or line: the dimmed page and the shadow set it apart. */}
          <div {...zone} className="shrink-0 touch-none select-none bg-card">
            <div data-sheet-handle aria-hidden className="flex h-5 items-end justify-center">
              <span className="h-1 w-9 rounded-full bg-fg-faint" />
            </div>
            <div data-sheet-title-row className="flex min-h-12 items-center gap-2 pb-1 pl-4 pr-1">
              {titleRow ? (
                <>
                  <Dialog.Title className="sr-only">{title}</Dialog.Title>
                  <div className="min-w-0 flex-1">{titleRow}</div>
                </>
              ) : (
                <Dialog.Title className="min-w-0 flex-1 truncate text-name font-semibold text-fg">{title}</Dialog.Title>
              )}
              <Dialog.Close asChild>
                <CloseButton />
              </Dialog.Close>
            </div>
          </div>
          {banner ? <div className="shrink-0 bg-panel">{banner}</div> : null}
          <div ref={body} className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain", !footer && "pb-safe")}>
            {description ? <Dialog.Description className="px-4 pt-3 text-label text-fg-muted">{description}</Dialog.Description> : null}
            {children}
          </div>
          {footer ? <div className="shrink-0 bg-panel pb-safe">{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
