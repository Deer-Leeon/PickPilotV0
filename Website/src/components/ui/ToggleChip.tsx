"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** One on/off filter. On is the selected fill, so it reads like a chosen segment. */
export function ToggleChip({ pressed, onChange, children, className }: { pressed: boolean; onChange: (pressed: boolean) => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={cn(
        "shrink-0 select-none rounded-lg px-3 py-1.5 text-label font-medium whitespace-nowrap transition",
        pressed ? "bg-selected font-semibold text-selected-fg" : "bg-inset text-fg-muted hover:text-fg-soft active:bg-raised",
        className,
      )}
    >
      {children}
    </button>
  );
}
