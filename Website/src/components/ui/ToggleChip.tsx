"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";

/** One on/off filter. On is the selected fill, so it reads like a chosen segment. */
export function ToggleChip({
  pressed,
  onChange,
  href,
  children,
  className,
}: {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  /** The address for this chip. A plain click still calls `onChange` and stays on this page. */
  href?: string;
  children: ReactNode;
  className?: string;
}) {
  const chip = cn(
    "shrink-0 select-none rounded-lg px-3 py-1.5 text-label font-medium whitespace-nowrap transition",
    pressed ? "bg-selected font-semibold text-selected-fg" : "bg-inset text-fg-muted hover:text-fg-soft active:bg-raised",
    className,
  );
  if (href) {
    return (
      <a href={href} role="button" aria-pressed={pressed} onClick={(event) => openPlayerClick(event, () => onChange(!pressed))} className={chip}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" aria-pressed={pressed} onClick={() => onChange(!pressed)} className={chip}>
      {children}
    </button>
  );
}
