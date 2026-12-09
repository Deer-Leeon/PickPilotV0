"use client";

import type { ReactNode } from "react";
import { PanelButton } from "@/components/shell/PanelButton";
import type { PanelView } from "@/components/shell/panelStore";
import { cn } from "@/lib/cn";

interface StudioPanelButtonProps {
  view: PanelView;
  /** Drop the pill look, for the phone tab bar. */
  bare?: boolean;
  className?: string | ((open: boolean) => string);
  children: ReactNode;
}

/** Studio's panel button: a pill, with the selected fill on the open one. */
export function StudioPanelButton({ view, bare = false, className, children }: StudioPanelButtonProps) {
  return (
    <PanelButton
      view={view}
      className={(open) =>
        cn(
          !bare && "tap-target shrink-0 rounded-full px-3 py-1.5 text-label font-semibold whitespace-nowrap transition-colors",
          !bare && (open ? "bg-selected text-selected-fg" : "bg-raised text-fg-soft hover:bg-active hover:text-fg active:bg-active"),
          typeof className === "function" ? className(open) : className,
        )
      }
    >
      {children}
    </PanelButton>
  );
}
