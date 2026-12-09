"use client";

import type { ReactNode, RefObject } from "react";
import { ContextBar, type GameCrumb } from "@/components/shell/ContextBar";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { SlateDate } from "@/data/types";
import { useCollapsingHeader } from "@/hooks/useCollapsingHeader";
import { MEDIA, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { formatGameCount, formatSlateDate } from "@/lib/format";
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
}

/**
 * The top of every Studio page, above its scroll area: date › game › player
 * with the Stand Outs button on phones, then the page's section tabs if it
 * has any. Every control in it answers a 44px tap.
 */
export function StudioPageHeader({ dates, selectedDate, onSelectDate, game, player, playerFrom, tabs, scroller, wideRow }: StudioPageHeaderProps) {
  const desktop = useMediaQuery(MEDIA.md);
  const collapsed = useCollapsingHeader(scroller, { enabled: !!tabs && !desktop, rowHeight: ROW_HEIGHT });
  const date = dates.find((entry) => entry.date === selectedDate);
  const crumbs = (
    <ContextBar
      className={cn("h-11 px-1.5 sm:px-3.5", wideRow && "sm:hidden")}
      resetKey={player ?? game?.selectedId ?? game?.shownId ?? selectedDate}
      date={
        <ChoiceMenu
          label="Choose a date"
          value={selectedDate}
          onSelect={onSelectDate}
          options={dates.map((entry) => ({ value: entry.date, label: formatSlateDate(entry), detail: formatGameCount(entry) }))}
          className="tap-target text-body font-semibold text-fg"
        >
          {date ? formatSlateDate(date) : "Slate"}
        </ChoiceMenu>
      }
      game={game}
      player={player}
      playerFrom={playerFrom}
      trailing={
        <StudioPanelButton view="standOuts" className="md:hidden">
          Stand Outs
        </StudioPanelButton>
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
