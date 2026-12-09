"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AnchoredPopover, useAnchoredPopover } from "./AnchoredPopover";
import { touchClass, usePhoneLook } from "./phoneLook";

interface TermProps {
  /** What the visitor sees, e.g. "USG%". Defaults to `term`. */
  children?: ReactNode;
  /** The word being defined, shown in bold in the popover. */
  term: string;
  definition: string;
  /** Punctuation right after the term. A line may break before anything that follows a button, so this is kept on the term's line. */
  after?: string;
  className?: string;
}

const HOVER_CLOSE_MS = 120;

/**
 * An abbreviation or label with its plain-English meaning one tap away.
 * Dotted underline; the definition opens on tap, click, Enter, or mouse hover,
 * and Escape closes it. Do not place it inside another button or link.
 */
export function Term({ children, term, definition, after, className }: TermProps) {
  const { anchor, id, armed, arm, open, setOpen } = useAnchoredPopover();
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressedWithMouse = useRef(false);
  // The 44px tap area reaches past the word, so whatever sits next to a Term must leave it room.
  const touch = touchClass(usePhoneLook(), "max-sm:tap-target");

  const hoverOpen = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (closing.current) clearTimeout(closing.current);
    arm();
    setOpen(true);
  };
  const hoverClose = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    closing.current = setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  };

  const button = (
    <button
      ref={anchor}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      onFocus={arm}
      onPointerDown={(event) => {
        pressedWithMouse.current = event.pointerType === "mouse";
        arm();
      }}
      onPointerEnter={hoverOpen}
      onPointerLeave={hoverClose}
      onClick={() => {
        arm();
        // Hover has already opened it for a mouse, so a click must not close it again.
        const mouse = pressedWithMouse.current;
        pressedWithMouse.current = false;
        setOpen((was) => mouse || !was);
      }}
      className={cn(
        "cursor-help rounded-sm underline decoration-fg-faint decoration-dotted underline-offset-2 hover:decoration-fg-muted",
        touch,
        className,
      )}
    >
      {children ?? term}
    </button>
  );

  return (
    <>
      {after ? (
        <span className="whitespace-nowrap">
          {button}
          {after}
        </span>
      ) : (
        button
      )}
      <AnchoredPopover
        anchor={anchor}
        id={id}
        armed={armed}
        open={open}
        onOpenChange={setOpen}
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        className="max-w-64 px-3 py-2 text-label text-fg-soft"
      >
        <span className="block font-semibold text-fg">{term}</span>
        <span className="mt-0.5 block">{definition}</span>
      </AnchoredPopover>
    </>
  );
}
