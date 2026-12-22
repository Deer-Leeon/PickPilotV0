"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CollapsiblePanel } from "@/components/shell/CollapsiblePanel";
import { SlipCount } from "@/components/shell/PanelButton";
import { PanelHeading, panelTitle, STAND_OUTS_HINT } from "@/components/shell/PanelHeading";
import { usePanel, type PanelView } from "@/components/shell/panelStore";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { PerformerRail } from "../players/PerformerRail";
import { useBoardRail } from "../players/boardRailStore";
import { PlayerPanel } from "./PlayerPanel";
import { StudioFinder, type FinderData } from "./StudioFinder";
import { sectionTitle } from "../shared/styles";
import { StudioSlip } from "./StudioSlip";

function panelOptions(): { id: PanelView; label: ReactNode }[] {
  return [
    { id: "standOuts", label: "Stand Outs" },
    { id: "slip", label: <>Slip · <SlipCount /></> },
  ];
}

/** One choice in the side panel's switch. */
function PanelChoice({
  selected,
  pressed,
  trigger,
  onClick,
  className,
  children,
}: {
  selected: boolean;
  /** Set when this button can be on or off on its own, rather than one of a pair. */
  pressed?: boolean;
  trigger?: PanelView;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role={pressed === undefined ? "radio" : undefined}
      aria-checked={pressed === undefined ? selected : undefined}
      aria-pressed={pressed}
      data-panel-trigger={trigger}
      onClick={onClick}
      className={cn(
        // 44px in a sheet, where it is tapped; the docked card from 1280px keeps the slimmer bar.
        "flex h-11 items-center justify-center text-label font-semibold xl:h-8",
        className,
        selected ? "bg-selected text-selected-fg" : "text-fg-muted hover:bg-raised hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Stand Outs or the slip. On the docked Players card, Top performers is its
 * own choice, so the way back is labeled. Everywhere else one of the two
 * stays showing. In the phone sheet the row is two 44px halves.
 */
function PanelSwitch({ inSheet = false, cover }: { inSheet?: boolean; cover?: PanelView | null }) {
  const panel = usePanel();
  const choosing = cover !== undefined;
  if (choosing) {
    const onList = cover === null;
    return (
      <div role="group" aria-label="Side panel" className="shrink-0 bg-inset">
        <button
          type="button"
          aria-pressed={onList}
          onClick={() => panel.selectPlayersCover(null)}
          className={cn(
            "flex h-11 w-full items-center justify-center px-3 text-body font-semibold xl:h-9",
            onList ? "bg-selected text-selected-fg" : "text-fg hover:bg-raised active:bg-raised",
          )}
        >
          {onList ? "Top performers" : "Back to top performers"}
        </button>
        <div className="grid grid-cols-2">
          {panelOptions().map((option) => (
            <PanelChoice
              key={option.id}
              selected={cover === option.id}
              pressed={cover === option.id}
              trigger={option.id}
              onClick={() => panel.selectPlayersCover(option.id)}
            >
              {option.label}
            </PanelChoice>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div role="radiogroup" aria-label="Side panel" className={cn("grid shrink-0 grid-cols-2 bg-inset", inSheet && "gap-1 rounded-lg p-1")}>
      {panelOptions().map((option) => (
        <PanelChoice
          key={option.id}
          selected={panel.chosen === option.id}
          trigger={option.id}
          onClick={() => panel.select(option.id)}
          className={inSheet ? "rounded-md" : undefined}
        >
          {option.label}
        </PanelChoice>
      ))}
    </div>
  );
}

interface StudioPanelProps extends FinderData {
  standOuts: ReactNode;
  /** The card's resting list: top performers on Players, standings on Matchup. Null on every other page. Matchup still opens on Stand Outs. */
  rail?: ReactNode;
  /**
   * Never docked, for the map: the tab bar's Slip opens it as a sheet below
   * 1280px. The map has no Stand Outs, so there is no switch to them.
   */
  sheetOnly?: boolean;
}

/** Studio's side panel. On Players the card rests on the top performers. On Matchup it opens on Stand Outs, and the standings stay one tap away. */
export function StudioPanel({ games, standOuts, rail = null, sheetOnly = false, ...finder }: StudioPanelProps) {
  const panel = usePanel();
  const stored = useBoardRail();
  const pathname = usePathname();
  const onPlayers = pathname.includes("/studio/players");
  const onMatchup = pathname.includes("/studio/matchup");
  const performers = rail ?? (onPlayers && stored ? <PerformerRail rows={stored.rows} onOpen={stored.open} hrefFor={(id) => routes.studioPlayers(finder.leagueId, id)} /> : null);
  const railOn = (onPlayers || onMatchup) && performers != null;
  const restId = onMatchup ? "standings" : "performers";
  const restLabel = onMatchup ? "Standings" : "Top performers";
  const { legs } = useSlip();
  // Players rests on the top performers. Matchup opens on Stand Outs. Other
  // pages stay closed until the saved view is known.
  const cover = railOn ? (onMatchup ? (panel.playersCover ?? "standOuts") : panel.playersCover) : null;
  const columnView = sheetOnly
    ? null
    : railOn
      ? cover === "standings"
        ? null
        : cover
      : onPlayers
        ? panel.chosen
        : panel.docked
          ? panel.view
          : null;
  const sheetView = panel.docked ? null : panel.view;
  const sheetHoldsStack = railOn && !panel.docked && sheetView != null;
  const slip = (sheetView ?? columnView) === "slip";
  const heading = (titleClassName: string) => (
    <PanelHeading slip={slip} count={legs.length} titleClassName={titleClassName} hintClassName="mt-0.5 text-label text-fg-muted" />
  );
  const stack = railOn ? (
    <PlayerPanel
      initial={sheetHoldsStack && sheetView ? sheetView : onMatchup ? "standOuts" : restId}
      restId={restId}
      restLabel={restLabel}
      performers={performers}
      standOuts={standOuts}
      slip={<StudioSlip games={games} />}
      standOutsHint={!onMatchup}
    />
  ) : null;
  const title = !stack ? panelTitle(slip, legs.length) : cover == null || cover === "standings" ? restLabel : panelTitle(cover === "slip", legs.length);
  return (
    <CollapsiblePanel
      view={railOn ? null : columnView}
      sheetView={sheetView}
      docked={sheetOnly ? false : panel.docked}
      dockable={!sheetOnly}
      title={title}
      lead={stack ? undefined : sheetOnly ? undefined : <PanelSwitch />}
      heading={stack ? null : heading(sectionTitle)}
      sheetTitleRow={stack ? <span className="sr-only">{title}</span> : sheetOnly ? heading("truncate text-name font-semibold text-fg") : <PanelSwitch inSheet />}
      sheetDescription={sheetOnly || slip || stack ? undefined : STAND_OUTS_HINT}
      sheetSize={sheetOnly ? "fit" : "tall"}
      onClose={panel.close}
      closable={false}
      above={sheetOnly ? undefined : <StudioFinder {...finder} games={games} />}
      slotClassName="m-3"
      cardClassName="rounded-xl bg-panel"
      standOuts={stack ? null : standOuts}
      rest={sheetHoldsStack ? undefined : (stack ?? undefined)}
    >
      {sheetHoldsStack ? stack : stack ? null : slip ? <StudioSlip games={games} /> : standOuts}
    </CollapsiblePanel>
  );
}
