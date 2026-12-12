"use client";

import { useRef, type PointerEventHandler, type ReactNode, type RefObject } from "react";
import { Popover } from "radix-ui";
import { cn } from "@/lib/cn";
import { usePortalContainer } from "./ThemeScope";

export interface AnchoredPopoverBodyProps {
  anchor: RefObject<HTMLButtonElement | null>;
  id: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  /**
   * Move focus into the popover when it opens (to the element marked
   * `data-autofocus`, else the first control) and back to the anchor when it
   * closes. Leave off for hints, where focus stays on the anchor.
   */
  takeFocus?: boolean;
  /** Read by screen readers when the popover holds controls. */
  label?: string;
  onPointerEnter?: PointerEventHandler;
  onPointerLeave?: PointerEventHandler;
  className?: string;
  /** A caret in the bubble's fill, pointing at the anchor. */
  caret?: boolean;
  children: ReactNode;
}

/**
 * The positioned bubble behind `AnchoredPopover`, loaded on first use so Radix
 * and its positioning code stay out of the first page load. Escape, a click
 * elsewhere or tabbing away closes it.
 */
export default function AnchoredPopoverBody({
  anchor,
  id,
  open,
  onOpenChange,
  side = "top",
  align = "center",
  takeFocus = false,
  label,
  onPointerEnter,
  onPointerLeave,
  className,
  caret = false,
  children,
}: AnchoredPopoverBodyProps) {
  const container = usePortalContainer();
  const content = useRef<HTMLDivElement>(null);
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Anchor virtualRef={anchor} />
      <Popover.Portal container={container}>
        <Popover.Content
          ref={content}
          id={id}
          aria-label={label}
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (!takeFocus) return;
            const root = content.current;
            (root?.querySelector<HTMLElement>("[data-autofocus]") ?? root?.querySelector<HTMLElement>("a, button"))?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // Only when focus was inside: a click on another control keeps its focus.
            if (takeFocus && (document.activeElement === document.body || content.current?.contains(document.activeElement))) {
              anchor.current?.focus();
            }
          }}
          onInteractOutside={(event) => {
            if (anchor.current?.contains(event.target as Node)) event.preventDefault();
          }}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          className={cn("z-50 animate-fade-in rounded-lg bg-raised text-left shadow-xl outline-none", className)}
        >
          {children}
          {caret ? <Popover.Arrow className="fill-raised" width={12} height={6} /> : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
