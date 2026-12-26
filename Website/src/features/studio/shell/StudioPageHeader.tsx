"use client";

import type { ReactNode, RefObject } from "react";
import { ContextBar, type GameCrumb } from "@/components/shell/ContextBar";
import type { SlateDate } from "@/data/types";
import { useCollapsingHeader } from "@/hooks/useCollapsingHeader";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { openPlayerClick } from "@/lib/openPlayerClick";
import { returnToSlate } from "@/lib/slateDate";
import { ReturnToTonight } from "./ReturnToTonight";
import { StudioDateMenu } from "./StudioDateMenu";
import { StudioPanelButton } from "./StudioPanelButtons";

/** The crumb row's height: 44px, one tap target tall. */
const ROW_HEIGHT = 44;

interface StudioPageHeaderProps {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  game?: GameCrumb;
  /** The player in front, as the last crumb. */
  player?: string | null;
  /** Show the player crumb only from this width up, where the page does not name the player itself. */
  playerFrom?: "lg";
  /** A second row of section tabs, which stays when the crumb row folds. */
  tabs?: ReactNode;
  /** The page's scroll area. With `tabs`, the crumb row folds on a scroll down below 768px and opens on a scroll up. */
  scroller?: RefObject<HTMLElement | null>;
  /** Replaces the crumb row from 640px, for a page that keeps its own desktop row. */
  wideRow?: ReactNode;
  /** A row above the crumbs, still above the tabs. Folds with the crumbs below 768px. */
  overRow?: ReactNode;
  /** A row under the crumbs, above the tabs. Folds with the crumbs below 768px. */
  underRow?: ReactNode;
  /** Clears the player and returns to tonight's board. */
  onAllPlayers?: () => void;
  /** The board's address, so All players works before the handler attaches. */
  allPlayersHref?: string;
  /** A control at the far right of the phone crumb row, after Stand Outs. */
  crumbTrailing?: ReactNode;
}

/**
 * The top of every Studio page, above its scroll area: any row the page
 * puts above the crumbs, then date › game › player with the Stand Outs
 * button on phones, then any row the page puts under those crumbs, then
 * the page's section tabs if it has any. Every control in it answers a
 * 44px tap.
 */
export function StudioPageHeader({ dates, selectedDate, onSelectDate, game, player, playerFrom, tabs, scroller, wideRow, overRow, underRow, onAllPlayers, allPlayersHref, crumbTrailing }: StudioPageHeaderProps) {
  const desktop = useMediaQuery(MEDIA.md);
  const collapsed = useCollapsingHeader(scroller, { enabled: !!tabs && !desktop, rowHeight: ROW_HEIGHT });
  const away = returnToSlate(dates, selectedDate);
  const crumbs = (
    <ContextBar
      className={cn("h-11 px-1.5 sm:px-3.5", wideRow && "sm:hidden")}
      start={away ? "start" : "end"}
      resetKey={player ?? game?.selectedId ?? game?.shownId ?? selectedDate}
      date={
        <span className="flex shrink-0 items-center gap-1.5">
          <StudioDateMenu dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} className="tap-target text-body font-semibold text-fg" />
          <ReturnToTonight dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} quiet className="sm:hidden" />
        </span>
      }
      game={game}
      player={player}
      playerFrom={playerFrom}
      trailing={
        <span className="flex shrink-0 items-center gap-1.5">
          {onAllPlayers && allPlayersHref ? (
            <a
              href={allPlayersHref}
              onClick={(event) => openPlayerClick(event, onAllPlayers)}
              className="tap-target h-11 shrink-0 rounded-lg px-2 text-body font-semibold whitespace-nowrap text-fg-soft hover:bg-raised hover:text-fg active:bg-raised"
            >
              All players
            </a>
          ) : null}
          <ReturnToTonight dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} className="hidden sm:inline-flex" />
          <StudioPanelButton view="standOuts" className="md:hidden">
            Stand Outs
          </StudioPanelButton>
          {crumbTrailing}
        </span>
      }
    />
  );
  return (
    <div className="shrink-0 bg-canvas">
      <div
        data-collapsed={collapsed}
        inert={collapsed}
        className="grid grid-rows-[1fr] transition-[grid-template-rows,visibility] duration-200 ease-out data-[collapsed=true]:invisible data-[collapsed=true]:grid-rows-[0fr] motion-reduce:transition-none"
      >
        <div className="min-h-0 overflow-hidden">
          {overRow}
          {crumbs}
          {wideRow ? <div className="hidden sm:block">{wideRow}</div> : null}
          {underRow}
        </div>
      </div>
      {tabs}
    </div>
  );
}
