"use client";

import type { ReactNode } from "react";
import { CollapsiblePanel } from "@/components/shell/CollapsiblePanel";
import { SlipCount } from "@/components/shell/PanelButton";
import { PanelHeading, panelTitle, STAND_OUTS_HINT } from "@/components/shell/PanelHeading";
import { usePanel, type PanelView } from "@/components/shell/panelStore";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import type { ShellGame } from "@/data/types";
import { sectionTitle } from "../shared/styles";
import { StudioSlip } from "./StudioSlip";

/**
 * Stand Outs or the slip, one rectangle the width of the card. One of the two
 * is always showing. In the phone sheet it is the title row: two 44px halves
 * in a well.
 */
function PanelSwitch({ inSheet = false }: { inSheet?: boolean }) {
  const panel = usePanel();
  const options: { id: PanelView; label: ReactNode }[] = [
    { id: "standOuts", label: "Stand Outs" },
    { id: "slip", label: <>Slip · <SlipCount /></> },
  ];
  return (
    <div role="radiogroup" aria-label="Side panel" className={cn("grid shrink-0 grid-cols-2 bg-inset", inSheet && "gap-1 rounded-lg p-1")}>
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
              // 44px in a sheet, where it is tapped; the docked card from 1280px keeps the slimmer bar.
              "flex h-11 items-center justify-center text-label font-semibold xl:h-8",
              inSheet && "rounded-md",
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

interface StudioPanelProps {
  games: readonly ShellGame[];
  standOuts: ReactNode;
  /**
   * Never docked, for the map: the tab bar's Slip opens it as a sheet below
   * 1280px. The map has no Stand Outs, so there is no switch to them.
   */
  sheetOnly?: boolean;
}

/** Studio's side panel. Stand Outs or the slip is always the docked card; the header chooses which. */
export function StudioPanel({ games, standOuts, sheetOnly = false }: StudioPanelProps) {
  const panel = usePanel();
  const { legs } = useSlip();
  const view = sheetOnly ? (panel.docked ? null : panel.view) : panel.docked ? panel.chosen : panel.view;
  const slip = view === "slip";
  const heading = (titleClassName: string) => (
    <PanelHeading slip={slip} count={legs.length} titleClassName={titleClassName} hintClassName="mt-0.5 text-label text-fg-muted" />
  );
  return (
    <CollapsiblePanel
      view={view}
      docked={sheetOnly ? false : panel.docked}
      dockable={!sheetOnly}
      title={panelTitle(slip, legs.length)}
      lead={sheetOnly ? undefined : <PanelSwitch />}
      heading={heading(sectionTitle)}
      sheetTitleRow={sheetOnly ? heading("truncate text-name font-semibold text-fg") : <PanelSwitch inSheet />}
      sheetDescription={sheetOnly || slip ? undefined : STAND_OUTS_HINT}
      sheetSize={sheetOnly ? "fit" : "tall"}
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
