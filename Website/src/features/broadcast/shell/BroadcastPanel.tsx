"use client";

import type { ReactNode } from "react";
import { CollapsiblePanel } from "@/components/shell/CollapsiblePanel";
import { PanelHeading, panelTitle } from "@/components/shell/PanelHeading";
import { usePanel } from "@/components/shell/panelStore";
import { SlipBody } from "@/features/slip/SlipPanel";
import { useSlip } from "@/features/slip/useSlip";

/** Broadcast's side panel: the page's Stand Outs or the research slip, opened from the header or the tab bar. */
export function BroadcastPanel({ standOuts }: { standOuts: ReactNode }) {
  const panel = usePanel();
  const { legs } = useSlip();
  const slip = panel.view === "slip";
  return (
    <CollapsiblePanel
      view={panel.view}
      docked={panel.docked}
      title={panelTitle(slip, legs.length)}
      heading={<PanelHeading slip={slip} count={legs.length} titleClassName="text-name font-semibold text-fg" hintClassName="mt-0.5 text-label text-fg-muted" />}
      onClose={panel.close}
      slotClassName="m-3"
      cardClassName="rounded-xl bg-panel"
      standOuts={standOuts}
    >
      {slip ? <SlipBody bookTile /> : standOuts}
    </CollapsiblePanel>
  );
}
