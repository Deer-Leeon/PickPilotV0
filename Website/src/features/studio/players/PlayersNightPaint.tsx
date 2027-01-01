"use client";

import type { RefObject } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { SlateDate } from "@/data/types";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { PlayersColumn } from "./column/PlayersColumn";
import { PlayersCenter, type PlayersCenterProps } from "./PlayersCenter";

/** The night already in hand. The column stays beside the board and the chart, from one player to the next. */
export function PlayersNightPaint({
  dates,
  page,
  detail,
  hasPlayers,
  ...center
}: PlayersCenterProps & {
  dates: readonly SlateDate[];
  page: RefObject<HTMLDivElement | null>;
  detail: RefObject<HTMLDivElement | null>;
  hasPlayers: boolean;
}) {
  const { date, today, pick, nav, namedId, waiting } = center;
  const onBoard = namedId == null;
  const playerName = onBoard || !hasPlayers ? null : ((pick.playerGame ? pick.selected?.name : waiting?.name) ?? null);
  return (
    <div className="@container/page flex min-h-0 min-w-0 flex-1 flex-col font-sans [&_.font-mono]:font-sans">
      <StudioPageHeader
        dates={dates}
        selectedDate={date}
        onSelectDate={pick.selectDate}
        game={nav.crumb}
        player={playerName}
        playerFrom="lg"
        onAllPlayers={onBoard ? undefined : pick.showBoard}
        allPlayersHref={onBoard ? undefined : nav.allPlayersHref}
      />
      {/* On a phone the page scrolls as one under the header; from @3xl the column and the center scroll on their own. */}
      <div ref={page} data-page-scroller className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset @3xl/page:flex-row @3xl/page:overflow-hidden">
        {hasPlayers ? (
          <>
            <PlayersColumn column={nav.column} />
            <div ref={detail} data-page-scroller className="min-w-0 flex-1 @3xl/page:overflow-y-auto">
              <PlayersCenter {...center} />
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="No props posted"
              description={date === today ? "The roster appears once tonight's rotations are up." : "The roster appears once this night's rotations are up."}
            />
          </div>
        )}
      </div>
    </div>
  );
}
