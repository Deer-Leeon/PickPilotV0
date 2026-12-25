"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { PropLogSummary } from "@/components/research/players/PropLogSummary";
import { PropPanel } from "@/components/research/prop/PropPanel";
import type { PlayerResearch, StatId, Team } from "@/data/types";
import { applyLogFilters, effectiveChoice, exactWindow, serializeLogFilters } from "@/lib/research/logFilters";
import { broadcastMarket } from "@/lib/research/broadcast/broadcastProps";
import { propLogBars } from "@/lib/research/broadcast/propLog";
import { orderProps } from "@/lib/research/studio/studioPlayer";
import type { CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { STUDIO_PRICE_LOOK } from "../shared/OddsButton";
import { useCollegeLinedParams } from "../studioParams";
import { CollegePlayerChange } from "./CollegePlayerRoster";

const COLLEGE_TRENDS = ["min", "fga"] as const;

function windowGame(item: PlayerResearch["gameLog"][number]) {
  return {
    id: item.id,
    date: item.date,
    opp: item.opponentAbbr,
    opponentAbbr: item.opponentAbbr,
    isHome: item.isHome,
    pts: item.pts,
    reb: item.reb,
    ast: item.ast,
    threes: item.threes,
  };
}

/** A lined college player: the NBA chart, hit rate and prices, with the college header and roster. */
export function CollegeLinedPlayerDetail({
  league,
  research,
  player,
  team,
  opponent,
  isHome,
  change,
}: {
  league: string;
  research: PlayerResearch;
  player: CollegeRosterPlayer;
  team: Team;
  opponent: Team;
  isHome: boolean;
  change: {
    away: Team;
    home: Team;
    awayPlayers: readonly CollegeRosterPlayer[];
    homePlayers: readonly CollegeRosterPlayer[];
    hrefFor: (id: string) => string;
  };
}) {
  const { stat, window, filters, setStat, setWindow, setFilters } = useCollegeLinedParams();
  const ordered = orderProps(research.props, research.gameLog);
  const prop = broadcastMarket(ordered, ordered.find((item) => item.isFeatured)?.stat ?? null, stat);
  const defaultStat = broadcastMarket(ordered, ordered.find((item) => item.isFeatured)?.stat ?? null, null)?.stat ?? null;
  const tonight = opponent.abbr;
  const choice = effectiveChoice(window, filters, tonight);
  const currentLog = research.gameLog.map(windowGame);
  const windowGames = applyLogFilters(research.gameLog, research.priorLog, research.missedLog, choice).games.map(windowGame);
  const bars = prop ? propLogBars(windowGames, prop.stat, prop.line, "season") : [];

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5 p-4 sm:p-5">
      <header {...flashKey(standOutTargets.hero)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-4">
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-title font-bold tracking-tight break-words text-fg">{player.name}</h2>
            <p className="text-label text-fg-muted">
              {player.position} · {team.abbr} {isHome ? "vs" : "@"} {opponent.abbr}
            </p>
          </div>
        </div>
        <CollegePlayerChange
          current={player}
          away={change.away}
          home={change.home}
          awayPlayers={change.awayPlayers}
          homePlayers={change.homePlayers}
          selectedId={player.id}
          hrefFor={change.hrefFor}
        />
      </header>
      <PropPanel
        league={league}
        look={STUDIO_PRICE_LOOK}
        research={research}
        ordered={ordered}
        prop={prop}
        choice={choice}
        trend={null}
        trends={COLLEGE_TRENDS}
        onStat={(next: StatId) => setStat(next === defaultStat ? null : next)}
        onChoice={(next) => {
          const preset = exactWindow(next, tonight);
          setWindow(preset === "prior" ? "season" : preset);
          setFilters(preset ? null : serializeLogFilters(next));
        }}
        onTrend={() => undefined}
      />
      {prop ? <PropLogSummary log={currentLog} prior={[]} bars={bars} stat={prop.stat} line={prop.line} /> : null}
    </div>
  );
}
