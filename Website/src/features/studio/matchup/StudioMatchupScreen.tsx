"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, League, SlateDate } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import type { MatchupForm } from "@/lib/research/studio/matchupForm";
import type { CollegeMatchupResearch } from "@/lib/research/studio/collegeMatchup";
import { liveHeader } from "@/lib/research/studio/liveHeader";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { nightGames } from "@/lib/research/studio/mockupNight";
import { routes } from "@/lib/routes";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useLoadedMatchup, useStampStudio, useStudioMatchupReplay, useStudioMatchupView } from "../studioParams";
import { MatchupNightBar } from "./MatchupNightBar";
import { NightStarButton } from "./NightStarButton";
import { StudioMatchupBar } from "./StudioMatchupBar";
import { MatchupCrumbLabel, StudioMatchupTop } from "./StudioMatchupTop";
import { StudioCollegeMatchup } from "./StudioCollegeMatchup";
import { StudioMatchupNba } from "./StudioMatchupNba";
import type { StudioMatchupBundle } from "./studioDuel";
import type { LiveMatchup } from "@/data/repository";
import { applyLiveNight, useLiveMatchup } from "./useLiveMatchup";
import { useMatchupSections } from "./useMatchupSections";

/**
 * The game in the URL on one page: parent tabs stay on screen, and only the
 * open parent is drawn. The night's games sit above the date and matchup row,
 * then Pre-game, Live and Post-game. On a phone the crumb row and those games
 * fold away on a scroll down, leaving the parent tabs.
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
  const replay = useStudioMatchupReplay();
  const headerLive = liveHeader(shownLive, shownLive?.status === "live" ? null : replay.play);
  const { setSample, setPlayers, setShare, setDist, setBench, setTeamWindow, setCompare, setAttack } = matchupView;
  const scroller = useRef<HTMLDivElement>(null);
  const game = night.find((entry) => entry.id === gameId);
  const bundle = bundles.find((entry) => entry.gameId === gameId && entry.date === game?.date);
  const form = game ? forms[game.id] : undefined;
  const selectorGames = useMemo(() => (game ? nightGames(game.date, shownGames) : null), [game, shownGames]);
  const nightGame = selectorGames?.find((entry) => entry.id === gameId);
  const onLiveMatchup = useCallback((payload: LiveMatchup) => {
    setOverlay(payload);
  }, []);
  useLiveMatchup({
    enabled: league.id === "nba" && (game?.status === "scheduled" || game?.status === "live"),
    date: game?.date ?? "",
    gameId: game?.id ?? "",
    onUpdate: onLiveMatchup,
  });
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  // Players can open on another night when this one has no roster, so player links name this matchup's night.
  const playerDate = selectedDate;
  const seasonLabel = league.seasonShortLabel;
  const stamp = useStampStudio();
  const view = { window: sample, players, share, dist, bench, team: teamWindow, compare, attack, stat, rotation };
  const sections = useMatchupSections({
    container: scroller,
    gameId: game?.id ?? "",
    date: selectedDate,
    league: league.id,
    status: game?.status ?? "scheduled",
    view,
  });
  const firstId = night[0]?.id ?? null;
  const gameHref = (id: string) => {
    const target = night.find((entry) => entry.id === id);
    return stamp(
      routes.studioMatchup(league.id, id === firstId ? undefined : id, dated, {
        ...view,
        section: sections.current,
        status: target?.status,
      }),
    );
  };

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
          game && selectorGames && nightGame ? (
            <div data-header-games="" className="px-2 pt-2 sm:px-8">
              <MatchupNightBar
                league={league.id}
                date={game.date}
                games={selectorGames}
                current={nightGame}
                hrefFor={(entry) => gameHref(entry.id)}
                label={`Games on ${formatWeekdayDate(game.date)}`}
                live={headerLive}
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
            <StudioMatchupBar game={game} parents={sections.parents} parent={sections.parent} onParent={sections.selectParent} />
          ) : undefined
        }
        crumbTrailing={
          game ? <NightStarButton league={league.id} date={game.date} gameId={game.id} awayAbbr={game.away.team.abbr} homeAbbr={game.home.team.abbr} /> : undefined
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
                parent={sections.parent}
                active={sections.active}
                onJump={sections.jump}
              />
            ) : (
              <p className="mt-5 text-body text-fg-muted">This game&apos;s research is opening.</p>
            )
          ) : (
            <StudioMatchupNba
              league={league.id}
              game={game}
              bundle={bundle}
              form={form}
              live={shownLive ?? null}
              parent={sections.parent}
              date={playerDate}
              sample={sample}
              players={players}
              share={share}
              dist={dist}
              bench={bench}
              teamWindow={teamWindow}
              compare={compare}
              attack={attack}
              seasonLabel={seasonLabel}
              active={sections.active}
              onJump={sections.jump}
              onSample={setSample}
              onPlayers={setPlayers}
              onShare={setShare}
              onDist={setDist}
              onBench={setBench}
              onTeamWindow={setTeamWindow}
              onCompare={setCompare}
              onAttack={setAttack}
            />
          )
        ) : (
          <EmptyState className="mt-3 rounded-xl bg-card" title="No games posted" description="The matchup opens once a game is on the slate." />
        )}
      </div>
    </>
  );
}
