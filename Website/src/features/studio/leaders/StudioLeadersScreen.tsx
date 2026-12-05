"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import { ToggleChip } from "@/components/ui/ToggleChip";
import type { Game, LeaderRow, League, SlateDate } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatPercent } from "@/lib/format";
import { explain } from "@/lib/glossary";
import { hitRateTone } from "@/lib/research/hitRate";
import { LEADER_WINDOWS, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { formatOdds } from "@/lib/research/odds";
import { sampleOptions } from "@/lib/research/sample";
import { routes } from "@/lib/routes";
import { StudioContextBar } from "../shell/StudioContextBar";
import { OddsButton } from "../shared/OddsButton";
import { StudioSearchField } from "../shared/StudioSearchField";
import { card, fieldLabel, pageTitle } from "../shared/styles";
import { STUDIO_MARKETS, STUDIO_MARKET_LABELS, filterStudioLeaders, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStudioLeaders, useStudioLeadersView } from "../studioParams";

const WINDOWS = sampleOptions(LEADER_WINDOWS);

const MARKETS = STUDIO_MARKETS.map((value) => ({ value, label: STUDIO_MARKET_LABELS[value] }));

/** Rank, player, hit rate, record, grade, price. The header and every row share it. */
const COLUMNS = "grid-cols-[3rem_minmax(0,1fr)_3.5rem_5.25rem_2.75rem_minmax(11rem,14rem)]";

const RATE_TONE = { good: "text-good-fg", warn: "text-warn-fg", bad: "text-bad-fg" } as const;

/** The slate's posted props, ranked by the selected window's hit rate. */
export function StudioLeadersScreen({
  league,
  dates,
  games,
  rows,
}: {
  league: League;
  dates: readonly SlateDate[];
  games: readonly Game[];
  rows: readonly LeaderRow[];
}) {
  const { selectedDate, selectDate, night, gameId, selectGame } = useStudioLeaders(dates, games);
  const dated = dates.find((entry) => entry.date === selectedDate)?.isToday ? undefined : selectedDate;
  const leadGame = night.find((game) => game.id === gameId);
  const matchupHref = useMatchupHref(league.id);
  const { window, market, gradeA, setWindow, setMarket, setGradeA } = useStudioLeadersView();
  const [query, setQuery] = useState("");
  const ranked = rankStudioLeaders(filterStudioLeaders(rows, { date: selectedDate, gameId, market, gradeA, query }), window);

  return (
    <>
      <StudioContextBar
        dates={dates}
        selectedDate={selectedDate}
        onSelectDate={selectDate}
        game={{
          night,
          selectedId: gameId,
          allGames: true,
          onSelect: selectGame,
          lead: leadGame ? { label: "Research matchup", href: matchupHref(leadGame, dated, night[0]?.id) } : undefined,
        }}
      />
      {/* On a phone the page scrolls as one; from 768px the filters stay put and the list scrolls under them. */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4 sm:px-6 md:flex md:flex-col md:overflow-hidden">
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h1 className={pageTitle}>Leaders</h1>
            <p className={cn(fieldLabel, "mt-1")}>
              Ranked by <Term {...explain("HIT_RATE")}>hit rate</Term> over the <Term {...explain("SAMPLE")} after=",">sample</Term> then by <Term {...explain("GRADE")}>grade</Term>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl label="Sample window" options={WINDOWS} value={window} onChange={setWindow} font="sans" />
            <SegmentedControl label="Market" options={MARKETS} value={market} onChange={setMarket} font="sans" />
            <ToggleChip pressed={gradeA} onChange={setGradeA}>
              Grade A only
            </ToggleChip>
            <StudioSearchField value={query} onChange={setQuery} label="Search players" className="min-w-40 flex-1 sm:w-44 sm:flex-none" />
          </div>
        </div>
        {ranked.length === 0 ? (
          <EmptyState className="mt-4 rounded-xl bg-card" title="No matching props" description="Widen the market, the grade, or the search." />
        ) : (
          <div className="@container mt-5 md:min-h-0 md:flex-1 md:overflow-y-auto">
            <div className={cn(card, "p-2")}>
              <div className={cn("hidden items-end gap-x-3 px-3 pb-2 text-caption text-fg-subtle @2xl:grid", COLUMNS)}>
                <span />
                <span>Player</span>
                <span className="col-span-2 text-right">Hit rate</span>
                <span className="text-center">Grade</span>
                <span className="text-right">Price</span>
              </div>
              <ol className="flex flex-col">
                {ranked.map((row, index) => (
                  <LeaderRowView key={row.id} league={league.id} row={row} rank={index + 1} window={window} date={dated} />
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function LeaderRowView({ league, row, rank, window, date }: { league: string; row: LeaderRow; rank: number; window: LeaderWindow; date?: string }) {
  const record = leaderWindowRecord(row, window);
  const playerId = row.target.kind === "player" ? row.target.playerId : null;
  const stat = row.target.kind === "player" ? row.target.stat : null;
  if (!record || !playerId || !stat || row.line === null) return null;
  const rate = record.hits / record.sample;
  return (
    <li
      {...flashKey(standOutTargets.leader(row.id))}
      className={cn("items-center gap-x-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-tint @2xl:grid", COLUMNS)}
    >
      <span className="hidden text-right text-label font-semibold text-fg-subtle tabular-nums @2xl:block">#{rank}</span>
      <Link href={routes.studioPlayers(league, playerId, date)} aria-label={`Research ${row.name}`} className="group flex w-full min-w-0 items-center gap-3 self-stretch">
        <span className="w-8 shrink-0 text-label font-semibold text-fg-subtle tabular-nums @2xl:hidden">#{rank}</span>
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-9!" />
        <span className="min-w-0">
          <span className="block truncate text-body font-semibold text-fg group-hover:text-accent-fg">{row.name}</span>
          <span className="mt-0.5 block truncate text-label text-fg-muted">
            {row.team.abbr} · {row.matchupLabel}
          </span>
        </span>
      </Link>
      <div className="mt-2 flex items-center gap-3 pl-11 @2xl:contents @2xl:mt-0">
        <span className={cn("w-12 shrink-0 text-right text-body font-semibold tabular-nums @2xl:w-auto", RATE_TONE[hitRateTone(rate)])}>
          {formatPercent(rate)}
        </span>
        <span className="w-16 shrink-0 text-right text-label text-fg-muted tabular-nums @2xl:w-auto">
          {record.hits} of {record.sample}
        </span>
        <span className="flex w-8 shrink-0 justify-center @2xl:w-auto">{row.grade ? <GradeBadge grade={row.grade} /> : null}</span>
        <SlipButton league={league} row={row} playerId={playerId} stat={stat} hits={record.hits} sample={record.sample} />
      </div>
    </li>
  );
}

function SlipButton({
  league,
  row,
  playerId,
  stat,
  hits,
  sample,
}: {
  league: string;
  row: LeaderRow;
  playerId: string;
  stat: NonNullable<Extract<LeaderRow["target"], { kind: "player" }>["stat"]>;
  hits: number;
  sample: number;
}) {
  const { legs, toggle } = useSlip();
  if (row.line === null) return null;
  const leg = propLeg({
    league,
    playerId,
    playerName: row.name,
    stat,
    line: row.line,
    side: "over",
    price: row.price,
    book: row.book,
    matchup: row.matchupLabel,
    hits,
    sample,
  });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <OddsButton saved={saved} onToggle={() => toggle(leg)} label={`${row.name} ${row.propLabel} at ${formatOdds(row.price)}`} className="min-w-0 flex-1 px-3 py-2 text-label @2xl:w-full">
      <span className="flex w-full items-center justify-between gap-3">
        <span className="truncate font-semibold">{row.propLabel}</span>
        <span className="shrink-0 tabular-nums text-fg-muted">{formatOdds(row.price)}</span>
      </span>
    </OddsButton>
  );
}
