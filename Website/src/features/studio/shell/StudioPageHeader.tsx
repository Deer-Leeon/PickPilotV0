"use client";

import type { ReactNode, RefObject } from "react";
import { ContextBar, type GameCrumb } from "@/components/shell/ContextBar";
import type { SlateDate } from "@/data/types";
import { useCollapsingHeader } from "@/hooks/useCollapsingHeader";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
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
  /** A source light beside the date, outside the date button. */
  mark?: ReactNode;
}

/**
 * The top of every Studio page, above its scroll area: date › game › player
 * with the Stand Outs button on phones, then the page's section tabs if it
 * has any. Every control in it answers a 44px tap.
 */
export function StudioPageHeader({ dates, selectedDate, onSelectDate, game, player, playerFrom, tabs, scroller, wideRow, mark }: StudioPageHeaderProps) {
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
          {mark}
          <StudioDateMenu dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} className="tap-target text-body font-semibold text-fg" />
          <ReturnToTonight dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} quiet className="sm:hidden" />
        </span>
      }
      game={game}
      player={player}
      playerFrom={playerFrom}
      trailing={
        <span className="flex shrink-0 items-center gap-1.5">
          <ReturnToTonight dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} className="hidden sm:inline-flex" />
          <StudioPanelButton view="standOuts" className="md:hidden">
            Stand Outs
          </StudioPanelButton>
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
          {crumbs}
          {wideRow ? <div className="hidden sm:block">{wideRow}</div> : null}
        </div>
      </div>
      {tabs}
    </div>
  );
}
