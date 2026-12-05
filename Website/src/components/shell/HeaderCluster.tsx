"use client";

import { Suspense, type ReactNode } from "react";
import { PreviewStyleSwitch } from "@/components/preview/PreviewChrome";
import type { PreviewStyle } from "@/lib/preview";
import { cn } from "@/lib/cn";
import { PanelButton, SlipCount } from "./PanelButton";

/**
 * The open fill. Closed, the button uses the same card shade and height as
 * the Colors and Styles groups, so the bar stays even when neither is open.
 */
function pill(tone: PreviewStyle, open: boolean): string {
  const chosen = tone === "classic" ? "bg-highlight text-highlight-fg" : tone === "broadcast" ? "bg-accent-soft text-accent-fg" : "bg-selected text-selected-fg";
  return cn(
    "inline-flex h-8 shrink-0 items-center rounded-full px-3.5 font-semibold whitespace-nowrap transition-colors",
    open ? chosen : "bg-card text-fg-soft hover:bg-raised hover:text-fg",
  );
}

/**
 * The right side of every top bar, in one size and one place. Colors is one
 * group, Styles is the next, and Stand Outs and the slip sit at the right
 * edge as their own buttons. Below 768px those two live in the phone tab bar.
 */
export function HeaderCluster({
  tone,
  beforeStandOuts,
  tools = true,
}: {
  tone: PreviewStyle;
  beforeStandOuts?: ReactNode;
  /** Stand Outs and the slip. The full map leaves them off. */
  tools?: boolean;
}) {
  return (
    <div className="text-header ml-auto flex shrink-0 items-center gap-4">
      {beforeStandOuts}
      <Suspense fallback={null}>
        <PreviewStyleSwitch tone={tone} />
      </Suspense>
      {tools ? (
        <div className="hidden items-center gap-2 md:flex">
          <PanelButton view="standOuts" className={(open) => pill(tone, open)}>
            Stand Outs
          </PanelButton>
          <PanelButton view="slip" className={(open) => pill(tone, open)}>
            Slip · <SlipCount />
          </PanelButton>
        </div>
      ) : null}
    </div>
  );
}
