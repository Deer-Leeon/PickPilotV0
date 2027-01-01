"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadMore } from "@/components/ui/LoadMore";
import { Term } from "@/components/ui/Term";
import type { Game, League, SlateDate } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { useStarted } from "@/hooks/useStarted";
import { cn } from "@/lib/cn";
import { explain } from "@/lib/glossary";
import { routes } from "@/lib/routes";
import { unpackLeaderBoard, type PackedLeaderBoard } from "@/lib/research/studio/leaderBoard";
import { filterStudioLeaders, leaderMarketOffer, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { card, fieldLabel, pageTitle } from "../shared/styles";
import { useMatchupHref } from "../shared/useMatchupHref";
import { DataAge } from "../shared/DataAge";
import { useStampStudio, useStudioLeaders, useStudioLeadersView } from "../studioParams";
import { LeaderRowView } from "./LeaderRowView";
import { LeadersControls } from "./LeadersControls";
import { useLeaderRows } from "./leaderRowsStore";
import { LEADER_COLUMNS } from "./leadersLayout";
import { useLeaderBatches } from "./useLeaderBatches";

/** The rows in the first HTML. The rest are added once the page has started. */
const FIRST_ROWS = 40;

/** The slate's posted props, ranked by the selected window's hit rate. */
export function StudioLeadersScreen({
  league,
  dates,
  games,
  board,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  board: PackedLeaderBoard;
}) {
  const { selectedDate, selectDate, night, gameId, selectGame } = useStudioLeaders(dates, games);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  const leadGame = night.find((game) => game.id === gameId);
  const matchupHref = useMatchupHref(league.id);
  const { window, market, gradeA, setWindow, setMarket, setGradeA } = useStudioLeadersView();
  const stamp = useStampStudio();
  const gameHref = (id: string) =>
    stamp(routes.studioLeaders(league.id, dated, { game: id || undefined, window, market, grade: gradeA ? "A" : undefined }));
  const [query, setQuery] = useState("");
  const started = useStarted();
  const rows = useMemo(() => unpackLeaderBoard(board), [board]);
  const publish = useLeaderRows((state) => state.publish);
  useEffect(() => {
    publish(rows);
    return () => publish(null);
  }, [publish, rows]);
  const ranked = useMemo(() => rankStudioLeaders(filterStudioLeaders(rows, { date: selectedDate, gameId, market, gradeA, query }), window), [rows, selectedDate, gameId, market, gradeA, query, window]);
  const nba = league.id === "nba";
  const offer = useMemo(() => (nba ? leaderMarketOffer(rankStudioLeaders(filterStudioLeaders(rows, { date: selectedDate, gameId, market: "ALL", gradeA }), window), market) : undefined), [nba, rows, selectedDate, gameId, gradeA, window, market]);
  const batches = useLeaderBatches(ranked, [selectedDate, gameId, market, gradeA, query, window].join("|"));
  const page = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  useScrollMemory(list, "list");

  return (
    <>
      <StudioPageHeader
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={{
          night,
          selectedId: gameId,
          allGames: true,
          onSelect: selectGame,
          hrefFor: gameHref,
          lead: leadGame ? { label: "Research matchup", href: matchupHref(leadGame, dated, night[0]?.id) } : undefined,
        }}
      />
      {/* On a phone the page scrolls as one; from 768px the filters stay put and the list scrolls under them. */}
      <div ref={page} data-page-scroller className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4 sm:px-6 md:flex md:flex-col md:overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className={pageTitle}>Leaders</h1>
            <p className={cn(fieldLabel, "mt-1")}>
              Ranked by <Term {...explain("HIT_RATE")}>hit rate</Term> over the <Term {...explain("SAMPLE")} after=",">sample</Term> then by <Term {...explain("GRADE")}>grade</Term>
            </p>
            <DataAge kind="props" games={night.filter((game) => ranked.some((row) => row.gameId === game.id))} />
          </div>
          <LeadersControls
            window={window}
            market={market}
            offer={offer}
            gradeA={gradeA}
            query={query}
            onWindow={setWindow}
            onMarket={setMarket}
            onGradeA={setGradeA}
            onQuery={setQuery}
          />
        </div>
        {ranked.length === 0 ? (
          <EmptyState className="mt-4 rounded-xl bg-card" title="No matching props" description="Widen the market, the grade, or the search." />
        ) : (
          <div ref={list} data-page-scroller className="@container mt-5 md:min-h-0 md:flex-1 md:overflow-y-auto">
            <div className={cn(card, "p-2")}>
              <div className={cn("hidden items-end gap-x-3 px-3 pb-2 text-caption text-fg-subtle @2xl:grid", LEADER_COLUMNS)}>
                <span />
                <span>Player</span>
                <span className="col-span-2 text-right">Hit rate</span>
                <span className="text-center">Grade</span>
                <span className="text-right">Price</span>
              </div>
              <ol className="flex flex-col">
                {(started ? (nba ? batches.drawn : ranked) : ranked.slice(0, FIRST_ROWS)).map((row, index) => (
                  <LeaderRowView key={row.id} league={league.id} row={row} rank={index + 1} window={window} date={selectedDate} />
                ))}
              </ol>
              {nba && started && batches.left > 0 ? <LoadMore drawn={batches.drawn.length} onMore={batches.more} /> : null}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
