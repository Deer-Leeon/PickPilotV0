"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import type { MatchupForm } from "@/lib/research/studio/matchupForm";
import type { CollegeMatchupResearch } from "@/lib/research/studio/collegeMatchup";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { SHARE_STATS, type ShareStat } from "@/lib/research/studio/scoringShare";
import { nightGames } from "@/lib/research/studio/mockupNight";
import { matchupHasGame, routes } from "@/lib/routes";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useLoadedMatchup, useStampStudio, useStudioMatchupSection, useStudioMatchupView } from "../studioParams";
import { TeamSelector } from "../shared/teams/TeamSelector";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { StudioMatchupBench } from "./StudioMatchupBench";
import { StudioMatchupCourt } from "./StudioMatchupCourt";
import { MatchupCrumbLabel, StudioMatchupTop } from "./StudioMatchupTop";
import { StudioMatchupGame } from "./StudioMatchupGame";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupPlayers } from "./StudioMatchupPlayers";
import { StudioMatchupShare } from "./StudioMatchupShare";
import { StudioCollegeMatchup } from "./StudioCollegeMatchup";
import type { StudioMatchupBundle } from "./studioDuel";
import type { LiveMatchup } from "@/data/repository";
import { applyLiveNight, useLiveMatchup } from "./useLiveMatchup";

/**
 * The game in the URL on one page: each section is its own card, under a
 * header that stays on screen. The night's games sit above the date and
 * matchup row, then the section tabs. On a phone the crumb row and those
 * games fold away on a scroll down, leaving the section tabs.
 */
export function StudioMatchupScreen({
  league,
  dates,
  games,
  bundles,
  forms,
  college,
  live,
}: {
  league: League;
  dates: readonly SlateDate[];
  /** The night's games. Another date is loaded when it is chosen. */
  games: readonly Game[];
  bundles: readonly StudioMatchupBundle[];
  /** Both clubs' form before each game, by game id. */
  forms: Readonly<Record<string, MatchupForm>>;
  /** College research for the opened game. Absent on the NBA page. */
  college?: CollegeMatchupResearch | null;
  /** The opened NBA live or final as the Game card reads it. Absent on a scheduled game, and on college. */
  live?: MockupLive | null;
}) {
  const [seen, setSeen] = useState({ games, live });
  const [overlay, setOverlay] = useState<LiveMatchup | null>(null);
  if (seen.games !== games || seen.live !== live) {
    setSeen({ games, live });
    setOverlay(null);
  }
  const shownGames = overlay ? applyLiveNight(games, overlay.games) : games;
  const shownLive = overlay ? overlay.live : live;
  const { selectedDate, night, gameId, selectDate, selectGame } = useLoadedMatchup(dates, shownGames);
  const matchupView = useStudioMatchupView();
  const { sample, players, share, dist, bench, teamWindow, compare, attack, stat, rotation } = matchupView;
  const { setSample, setPlayers, setShare, setDist, setBench, setTeamWindow, setCompare, setAttack } = matchupView;
  const scroller = useRef<HTMLDivElement>(null);
  const game = night.find((entry) => entry.id === gameId);
  const bundle = bundles.find((entry) => entry.gameId === gameId && entry.date === game?.date);
  const form = game ? forms[game.id] : undefined;
  const selectorGames = useMemo(() => (game ? nightGames(game.date, shownGames) : null), [game, shownGames]);
  const onLiveMatchup = useCallback((payload: LiveMatchup) => {
    setOverlay(payload);
  }, []);
  useLiveMatchup({
    enabled: league.id === "nba" && game?.status === "live",
    date: game?.date ?? "",
    gameId: game?.id ?? "",
    onUpdate: onLiveMatchup,
  });
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  // Players can open on another night when this one has no roster, so player links name this matchup's night.
  const playerDate = selectedDate;
  const seasonLabel = league.seasonShortLabel;
  const stamp = useStampStudio();
  const [section] = useStudioMatchupSection();
  const firstId = night[0]?.id ?? null;
  const gameHref = (id: string) =>
    stamp(
      routes.studioMatchup(league.id, id === firstId ? undefined : id, dated, {
        window: sample,
        players,
        share,
        dist,
        bench,
        team: teamWindow,
        compare,
        attack,
        stat,
        rotation,
        section,
      }),
    );

  return (
    <>
      <StudioPageHeader
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={
          game
            ? {
                night,
                selectedId: game.id,
                onSelect: selectGame,
                hrefFor: gameHref,
                lead: { label: "Players in this game", href: stamp(routes.studioPlayers(league.id, undefined, playerDate, game.id)) },
                label: <MatchupCrumbLabel game={game} />,
              }
            : undefined
        }
        scroller={scroller}
        overRow={
          game && selectorGames ? (
            <div data-header-games="" className="px-5 pt-2 sm:px-8">
              <TeamSelector
                games={selectorGames}
                currentId={game.id}
                hrefFor={(entry) => gameHref(entry.id)}
                label={`Games on ${formatWeekdayDate(game.date)}`}
              />
            </div>
          ) : undefined
        }
        wideRow={
          <StudioMatchupTop
            league={league.id}
            dates={dates}
            selectedDate={selectedDate}
            onSelectDate={selectDate}
            night={night}
            game={game}
            onSelectGame={selectGame}
            hrefFor={gameHref}
            date={playerDate}
          />
        }
        tabs={
          game && bundle ? (
            <StudioMatchupBar league={league.id} game={game} date={selectedDate} view={{ window: sample, players, share, dist, bench, team: teamWindow, compare, attack, stat, rotation }} container={scroller} />
          ) : undefined
        }
      />
      <div ref={scroller} data-page-scroller className="relative min-h-0 flex-1 overflow-y-auto px-5 pb-8 sm:px-8">
        {game && bundle && form && selectorGames ? (
          league.id === "cbb" ? (
            college && college.gameId === game.id ? (
              <StudioCollegeMatchup
                league={league.id}
                game={game}
                bundle={bundle}
                form={form}
                research={college}
                dist={dist}
                onDist={setDist}
                sample={sample}
                seasonLabel={seasonLabel}
                onSample={setSample}
              />
            ) : (
              <p className="mt-5 text-body text-fg-muted">This game&apos;s research is opening.</p>
            )
          ) : (
            <div className="flex flex-col">
              <StudioMatchupOdds league={league.id} game={game} bundle={bundle} {...form} />
              <StudioMatchupCourt league={league.id} game={game} bundle={bundle} date={playerDate} />
              <StudioMatchupLineups
                league={league.id}
                game={game}
                bundle={bundle}
                date={playerDate}
                sample={sample}
                seasonLabel={seasonLabel}
                onSample={setSample}
                teamWindow={teamWindow}
                onTeamWindow={setTeamWindow}
                compare={compare}
                onCompare={setCompare}
                attack={attack}
                onAttack={setAttack}
              />
              <StudioMatchupPlayers
                key={`${game.id}-${players}`}
                league={league.id}
                game={game}
                date={playerDate}
                sample={players}
                seasonLabel={seasonLabel}
                onSample={setPlayers}
                players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench]}
              />
              <StudioMatchupShare
                gameAway={game.away}
                gameHome={game.home}
                away={[...bundle.awayStarters, ...bundle.awayBench]}
                home={[...bundle.homeStarters, ...bundle.homeBench]}
                sample={share}
                seasonLabel={seasonLabel}
                onSample={setShare}
                stat={(SHARE_STATS as readonly string[]).includes(dist) ? (dist as ShareStat) : "pts"}
                onStat={setDist}
              />
              <StudioMatchupBench game={game} bundle={bundle} sample={bench} seasonLabel={seasonLabel} onSample={setBench} />
              <StudioMatchupInjuries league={league.id} game={game} bundle={bundle} date={playerDate} />
              {matchupHasGame("nba", game.status) ? <StudioMatchupGame live={shownLive ?? null} /> : null}
            </div>
          )
        ) : (
          <EmptyState className="mt-3 rounded-xl bg-card" title="No games posted" description="The matchup opens once a game is on the slate." />
        )}
      </div>
    </>
  );
}
