"use client";

import { useEffect, useRef, type FocusEvent, type PointerEvent } from "react";
import { useAnchoredPopover } from "./AnchoredPopover";

const HOVER_CLOSE_MS = 120;

/**
 * A bubble that opens on mouse hover and on a tap or key press. With
 * `onFocus` it also opens when the keyboard reaches its button. `held` keeps
 * it open from outside, as a highlighted search result does, and `onRelease`
 * hears that it was dismissed.
 */
export function useHintPopover({ onFocus = false, held = false, onRelease }: { onFocus?: boolean; held?: boolean; onRelease?: () => void } = {}) {
  const { anchor, id, armed, arm, open, setOpen } = useAnchoredPopover();
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressedWithMouse = useRef(false);
  const stay = () => {
    if (closing.current) clearTimeout(closing.current);
    closing.current = null;
  };
  useEffect(() => stay, []);

  const change = (next: boolean) => {
    stay();
    setOpen(next);
    if (!next && held) onRelease?.();
  };
  const hoverOpen = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    stay();
    arm();
    setOpen(true);
  };
  const hoverClose = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    stay();
    closing.current = setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  };
  const shown = open || held;

  return {
    open: shown,
    trigger: {
      ref: anchor,
      type: "button" as const,
      "aria-haspopup": "dialog" as const,
      "aria-expanded": shown,
      "aria-controls": shown ? id : undefined,
      onFocus: (event: FocusEvent<HTMLButtonElement>) => {
        arm();
        if (onFocus && event.currentTarget.matches(":focus-visible")) change(true);
      },
      onBlur: onFocus ? () => change(false) : undefined,
      onPointerDown: (event: PointerEvent) => {
        pressedWithMouse.current = event.pointerType === "mouse";
        arm();
      },
      onPointerEnter: hoverOpen,
      onPointerLeave: hoverClose,
      onClick: () => {
        arm();
        // Hover has already opened it for a mouse, so a click must not close it again.
        const mouse = pressedWithMouse.current;
        pressedWithMouse.current = false;
        if (mouse) {
          stay();
          setOpen(true);
        } else change(!shown);
      },
    },
    bubble: { anchor, id, armed: armed || held, open: shown, onOpenChange: change, onPointerEnter: hoverOpen, onPointerLeave: hoverClose },
  };
}
