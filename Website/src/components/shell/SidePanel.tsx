"use client";

import type { ReactNode } from "react";
import { SlipBody } from "@/features/slip/SlipPanel";
import { useSlip } from "@/features/slip/useSlip";
import { CollapsiblePanel } from "./CollapsiblePanel";
import { PanelHeading, panelTitle } from "./PanelHeading";
import { usePanel, usePanelAttribute } from "./panelStore";

interface SidePanelProps {
  /** The current page's stand-outs, from the `@standouts` route that mirrors it. */
  standOuts: ReactNode;
}

/**
 * Classic's side panel: the page's Stand Outs or the research slip, opened
 * from the header or the phone tab bar. Stand Outs is open on a first
 * visit, and the choice is remembered after that.
 *
 * Docked, it is a card of its own: as far from the top bar as the page's
 * first card and, from 2xl up, as far from the edge of the screen as the page
 * is from the rail. It is not one of the page's cards, so it has the panel
 * shade the sheets use, lit faintly from the top, and what it holds sits on it
 * as raised tiles.
 */
export function SidePanel({ standOuts }: SidePanelProps) {
  usePanelAttribute();
  const panel = usePanel();
  const { legs } = useSlip();
  const slip = panel.view === "slip";
  return (
    <CollapsiblePanel
      view={panel.view}
      docked={panel.docked}
      title={panelTitle(slip, legs.length)}
      heading={<PanelHeading slip={slip} count={legs.length} titleClassName="text-name font-bold tracking-tight text-fg" hintClassName="text-label text-fg-muted" />}
      onClose={panel.close}
      slotClassName="my-5 mr-5 2xl:mr-10"
      cardClassName="rounded-2xl bg-panel bg-linear-to-b from-tint to-transparent to-[7rem] shadow-xl"
      standOuts={standOuts}
    >
      {slip ? <SlipBody bookTile /> : standOuts}
    </CollapsiblePanel>
  );
}
