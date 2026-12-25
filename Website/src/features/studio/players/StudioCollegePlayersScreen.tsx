"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui/EmptyState";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { routes } from "@/lib/routes";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useCollegePlayersWindow, useStampStudio } from "../studioParams";
import { CollegeLinedPlayerDetail } from "./CollegeLinedPlayerDetail";
import { CollegePlayerDetail } from "./CollegePlayerDetail";
import { CollegePlayerRoster } from "./CollegePlayerRoster";
import type { CollegePlayersData } from "./loadCollegePlayers";

/** College Players: a roster from the saved box, then one player's log and averages. */
export function StudioCollegePlayersScreen({
  league,
  dates,
  date,
  today,
  night,
  game,
  defaultGameId,
  roster,
  player,
  team,
  opponent,
  log,
  research,
}: CollegePlayersData) {
  const { window: sample, setWindow } = useCollegePlayersWindow();
  const stamp = useStampStudio();
  const router = useRouter();
  const matchupHref = useMatchupHref(league.id);
  const page = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  useScrollMemory(detail, "detail");
  const dated = date === today ? undefined : date;
  const firstId = night[0]?.id;
  const gameHref = (id: string) => stamp(routes.studioPlayers(league.id, undefined, dated, id === defaultGameId ? undefined : id, { window: sample }));
  const playerHref = (id: string) =>
    stamp(routes.studioPlayers(league.id, id, dated, game && game.id !== defaultGameId ? game.id : undefined, { window: sample }));
  const selectDate = (next: string) => {
    router.push(stamp(routes.studioPlayers(league.id, undefined, next === today ? undefined : next)));
  };
  const selectGame = (id: string) => {
    router.push(gameHref(id));
  };

  return (
    <div className="@container/page flex min-h-0 min-w-0 flex-1 flex-col font-sans">
      <StudioPageHeader
        dates={dates}
        selectedDate={date}
        onSelectDate={selectDate}
        game={
          game
            ? {
                night,
                selectedId: game.id,
                onSelect: selectGame,
                hrefFor: gameHref,
                lead: { label: "Research matchup", href: matchupHref(game, dated, firstId) },
              }
            : undefined
        }
        player={player?.name ?? null}
        playerFrom="lg"
      />
      <div
        ref={page}
        data-page-scroller
        className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-inset @3xl:overflow-hidden"
      >
        {!game || (!player && roster.away.length === 0 && roster.home.length === 0) ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState title="No saved box" description="The roster appears once a club on this night has a saved box." />
          </div>
        ) : player && team && opponent && game ? (
          <div className="flex flex-1 flex-col @3xl:min-h-0 @3xl:flex-row">
            <CollegePlayerRoster
              away={game.away.team}
              home={game.home.team}
              awayPlayers={roster.away}
              homePlayers={roster.home}
              selectedId={player.id}
              hrefFor={playerHref}
            />
            <div ref={detail} data-page-scroller className="@container min-w-0 flex-1 @3xl:overflow-y-auto">
              {research ? (
                <CollegeLinedPlayerDetail
                  league={league.id}
                  research={research}
                  player={player}
                  team={team}
                  opponent={opponent}
                  isHome={team.id === game.home.team.id}
                  change={{
                    away: game.away.team,
                    home: game.home.team,
                    awayPlayers: roster.away,
                    homePlayers: roster.home,
                    hrefFor: playerHref,
                  }}
                />
              ) : (
                <CollegePlayerDetail
                  player={player}
                  team={team}
                  opponent={opponent}
                  isHome={team.id === game.home.team.id}
                  log={log}
                  window={sample}
                  onWindow={setWindow}
                  change={{
                    away: game.away.team,
                    home: game.home.team,
                    awayPlayers: roster.away,
                    homePlayers: roster.home,
                    hrefFor: playerHref,
                  }}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState title="No saved box" description="This game has no saved box for either club." />
          </div>
        )}
      </div>
    </div>
  );
}
