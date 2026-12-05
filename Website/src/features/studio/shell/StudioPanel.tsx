"use client";

import type { ReactNode } from "react";
import { CollapsiblePanel } from "@/components/shell/CollapsiblePanel";
import { SlipCount } from "@/components/shell/PanelButton";
import { PanelHeading, panelTitle } from "@/components/shell/PanelHeading";
import { usePanel, type PanelView } from "@/components/shell/panelStore";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import type { Game } from "@/data/types";
import { sectionTitle } from "../shared/styles";
import { StudioSlip } from "./StudioSlip";

/** Stand Outs or the slip, one rectangle the width of the card. One of the two is always showing. */
function PanelSwitch() {
  const panel = usePanel();
  const options: { id: PanelView; label: ReactNode }[] = [
    { id: "standOuts", label: "Stand Outs" },
    { id: "slip", label: <>Slip · <SlipCount /></> },
  ];
  return (
    <div role="radiogroup" aria-label="Side panel" className="grid shrink-0 grid-cols-2 bg-inset">
      {options.map((option) => {
        const selected = panel.chosen === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-panel-trigger={option.id}
            onClick={() => panel.select(option.id)}
            className={cn(
              "flex h-8 items-center justify-center text-label font-semibold",
              selected ? "bg-selected text-selected-fg" : "text-fg-muted hover:text-fg",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Studio's side panel. Stand Outs or the slip is always the docked card; the header chooses which. */
export function StudioPanel({ games, standOuts }: { games: readonly Game[]; standOuts: ReactNode }) {
  const panel = usePanel();
  const { legs } = useSlip();
  const view = panel.docked ? panel.chosen : panel.view;
  const slip = view === "slip";
  return (
    <CollapsiblePanel
      view={view}
      docked={panel.docked}
      title={panelTitle(slip, legs.length)}
      lead={<PanelSwitch />}
      heading={<PanelHeading slip={slip} count={legs.length} titleClassName={sectionTitle} hintClassName="mt-0.5 text-label text-fg-muted" />}
      onClose={panel.close}
      closable={false}
      slotClassName="m-3"
      cardClassName="rounded-xl bg-panel"
      standOuts={standOuts}
    >
      {slip ? <StudioSlip games={games} /> : standOuts}
    </CollapsiblePanel>
  );
}
