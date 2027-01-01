"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AnchoredPopover } from "./AnchoredPopover";
import { touchClass, usePhoneLook } from "./phoneLook";
import { useHintPopover } from "./useHintPopover";

/**
 * A small control that explains itself in a bubble on hover, keyboard focus
 * or a tap. Do not place it inside another button or link.
 */
export function HintButton({
  label,
  hint,
  children,
  className,
  held,
  onRelease,
  inList = false,
  side,
  ...data
}: {
  /** What a screen reader hears. */
  label: string;
  hint: ReactNode;
  children: ReactNode;
  className?: string;
  held?: boolean;
  onRelease?: () => void;
  /** Beside an option the arrow keys walk. The option speaks for it, so Tab skips it. */
  inList?: boolean;
  side?: "top" | "bottom";
  [key: `data-${string}`]: string | undefined;
}) {
  const { open, trigger, bubble } = useHintPopover({ onFocus: true, held, onRelease });
  const touch = touchClass(usePhoneLook(), "max-sm:tap-target");
  return (
    <>
      <button
        {...trigger}
        {...data}
        aria-label={label}
        tabIndex={inList ? -1 : undefined}
        aria-hidden={inList ? true : undefined}
        data-open={open ? "" : undefined}
        className={cn("cursor-help transition-colors", touch, className)}
      >
        {children}
      </button>
      <AnchoredPopover {...bubble} side={side} label={label} className="max-w-64 px-3 py-2 text-label text-fg-soft">
        {hint}
      </AnchoredPopover>
    </>
  );
}
