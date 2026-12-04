"use client";

import { useRef } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import { routes } from "@/lib/routes";
import { StudioContextBar } from "../shell/StudioContextBar";
import { useStudioMatchup, useStudioMatchupView } from "../studioParams";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { StudioMatchupComparison } from "./StudioMatchupComparison";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import type { StudioMatchupBundle } from "./studioDuel";

/**
 * The game in the URL on one page: odds first, then the lineups, the
 * injuries and the team comparison, under a header that stays on screen.
 */
export function StudioMatchupScreen({
  league,
  dates,
  games,
  bundles,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  bundles: readonly StudioMatchupBundle[];
}) {
  const { selectedDate, selectDate, night, gameId, selectGame } = useStudioMatchup(dates, games);
  const { sample, stat, rotation, setSample, setStat, setRotation } = useStudioMatchupView();
  const scroller = useRef<HTMLDivElement>(null);
  const mainLines = useRef<HTMLElement>(null);
  const bundle = bundles.find((entry) => entry.gameId === gameId);
  const game = night.find((entry) => entry.id === gameId);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;

  // A bench player is only listed in the full rotation, so a stand-out about one opens it first.
  useLocateStandOut((targets, event) => {
    if (!bundle || rotation === "full") return;
    const bench = [...bundle.awayBench, ...bundle.homeBench].map(({ player }) => standOutTargets.player(player.player.id));
    if (bench.includes(targets[0] ?? "")) {
      event.preventDefault();
      setRotation("full");
    }
  });

  return (
    <>
      <StudioContextBar
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={{
          night,
          selectedId: gameId,
          onSelect: selectGame,
          lead: gameId ? { label: "Players in this game", href: routes.studioPlayers(league.id, undefined, dated, gameId) } : undefined,
        }}
      />
      {/* No top padding: the sticky header would stop short of the edge by that much. */}
      {/* Anchoring would hold the section still when the header closes up, and give the height straight back. */}
      <div ref={scroller} className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-8 [overflow-anchor:none] sm:px-6">
        {game && bundle ? (
          <>
            <StudioMatchupBar
              league={league.id}
              game={game}
              date={selectedDate}
              view={{ window: sample, stat, rotation }}
              onSample={setSample}
              container={scroller}
              mainLines={mainLines}
            />
            <StudioMatchupOdds league={league.id} game={game} bundle={bundle} mainLinesRef={mainLines} />
            <StudioMatchupLineups
              league={league.id}
              game={game}
              bundle={bundle}
              date={dated}
              sample={sample}
              stat={stat}
              rotation={rotation}
              onStat={setStat}
              onRotation={setRotation}
            />
            <StudioMatchupInjuries league={league.id} game={game} bundle={bundle} date={dated} />
            <StudioMatchupComparison league={league.id} game={game} bundle={bundle} date={dated} sample={sample} />
          </>
        ) : (
          <EmptyState className="mt-3 rounded-xl bg-card" title="No games posted" description="The matchup opens once a game is on the slate." />
        )}
      </div>
    </>
  );
}
