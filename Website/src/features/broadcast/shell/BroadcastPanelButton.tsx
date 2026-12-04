"use client";

import type { ReactNode } from "react";
import { PanelButton } from "@/components/shell/PanelButton";
import type { PanelView } from "@/components/shell/panelStore";
import { cn } from "@/lib/cn";

interface BroadcastPanelButtonProps {
  view: PanelView;
  /** Drop the pill look, for the phone tab bar. */
  bare?: boolean;
  className?: string | ((open: boolean) => string);
  children: ReactNode;
}

/** Broadcast's panel button: a pill, filled with the accent while its view is open. */
export function BroadcastPanelButton({ view, bare = false, className, children }: BroadcastPanelButtonProps) {
  return (
    <PanelButton
      view={view}
      className={(open) =>
        cn(
          !bare && "shrink-0 rounded-full px-3 py-1.5 text-label font-semibold whitespace-nowrap transition-colors",
          !bare && (open ? "bg-accent-soft text-accent-fg" : "bg-raised text-fg-soft hover:bg-active hover:text-fg"),
          typeof className === "function" ? className(open) : className,
        )
      }
    >
      {children}
    </PanelButton>
  );
}
