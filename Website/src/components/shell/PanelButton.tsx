"use client";

import { useState, type ReactNode } from "react";
import { slipTitle } from "@/features/slip/slipCopy";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { SIDE_PANEL_ID } from "./CollapsiblePanel";
import { usePanel, type PanelView } from "./panelStore";

interface PanelButtonProps {
  view: PanelView;
  /** The design's look, given whether this view is the one open. */
  className: (open: boolean) => string;
  children: ReactNode;
}

/**
 * Opens the side panel on Stand Outs or the slip, swaps to it from the other
 * one, or closes it. Each design draws it its own way.
 */
export function PanelButton({ view, className, children }: PanelButtonProps) {
  const panel = usePanel();
  const { legs } = useSlip();
  const open = panel.view === view;
  return (
    <button
      type="button"
      data-panel-trigger={view}
      aria-expanded={open}
      aria-controls={open && panel.docked ? SIDE_PANEL_ID : undefined}
      aria-label={view === "slip" ? slipTitle(legs.length) : undefined}
      onClick={() => panel.toggle(view)}
      className={className(open)}
    >
      {children}
    </button>
  );
}

/**
 * The number of picks. It gives a short pulse when a pick is added or removed,
 * never on load, and stays still when the system asks for reduced motion.
 */
export function SlipCount() {
  const { legs, hydrated } = useSlip();
  const count = legs.length;
  const [seen, setSeen] = useState<number | null>(null);
  const [pulse, setPulse] = useState(0);
  if (hydrated && seen !== count) {
    if (seen !== null) setPulse(pulse + 1);
    setSeen(count);
  }
  return (
    <span key={pulse} className={cn("inline-block tabular-nums", pulse > 0 && "animate-count-pop motion-reduce:animate-none")}>
      {count}
    </span>
  );
}
