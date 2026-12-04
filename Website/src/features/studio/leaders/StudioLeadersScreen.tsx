"use client";

import { useState } from "react";
import Link from "next/link";
import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { oddsPrice } from "@/components/research/PriceButton";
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
import { LEADER_WINDOWS, leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { formatOdds } from "@/lib/research/odds";
import { sampleOptions } from "@/lib/research/sample";
import { routes } from "@/lib/routes";
import { StudioContextBar } from "../shell/StudioContextBar";
import { FormTicks } from "@/components/research/FormTicks";
import { OddsButton } from "../shared/OddsButton";
import { StudioSearchField } from "../shared/StudioSearchField";
import { card, fieldLabel, pageTitle } from "../shared/styles";
import { STUDIO_MARKETS, STUDIO_MARKET_LABELS, filterStudioLeaders, rankStudioLeaders } from "@/lib/research/studio/studioLeaders";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStudioLeaders, useStudioLeadersView } from "../studioParams";

const WINDOWS = sampleOptions(LEADER_WINDOWS);

const MARKETS = STUDIO_MARKETS.map((value) => ({ value, label: STUDIO_MARKET_LABELS[value] }));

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
        <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className={pageTitle}>Leaders</h1>
            <p className={cn(fieldLabel, "mt-1")}>
              Ranked by <Term {...explain("HIT_RATE")}>hit rate</Term> over the <Term {...explain("SAMPLE")} after=",">sample</Term> then by <Term {...explain("GRADE")}>grade</Term>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={fieldLabel}>
              <Term {...explain("SAMPLE")}>Sample</Term>
            </span>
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
          <div className="@container mt-4 md:min-h-0 md:flex-1 md:overflow-y-auto">
            <ol className={cn(card, "grid grid-cols-[auto_auto_auto_minmax(0,1fr)_auto] gap-y-1 p-2 @3xl:grid-cols-[auto_auto_auto_minmax(0,1fr)_repeat(4,auto)]")}>
              {ranked.map((row, index) => (
                <LeaderRowView key={row.id} league={league.id} row={row} rank={index + 1} window={window} date={dated} />
              ))}
            </ol>
          </div>
        )}
      </div>
    </>
  );
}

function LeaderRowView({ league, row, rank, window, date }: { league: string; row: LeaderRow; rank: number; window: LeaderWindow; date?: string }) {
  const record = leaderWindowRecord(row, window);
  const flags = window === "l5" ? row.lastFive : row.lastTen;
  const playerId = row.target.kind === "player" ? row.target.playerId : null;
  const stat = row.target.kind === "player" ? row.target.stat : null;
  if (!record || !playerId || !stat || row.line === null) return null;
  return (
    // Rows share the list's columns (subgrid), so every row lines up. A narrow card stacks the row:
    // the player and grade, then the form, rate and price under the name. From @3xl it is one line,
    // the grade placed after the rate with `order`.
    <li
      {...flashKey(standOutTargets.leader(row.id))}
      className="col-span-full grid grid-cols-subgrid items-center gap-x-3 gap-y-2 rounded-lg px-3 py-2.5 transition-colors hover:bg-tint"
    >
      <span className="w-8 text-label font-semibold text-fg-subtle tabular-nums">#{rank}</span>
      <span aria-hidden="true" className="h-8 w-1 rounded-full" style={{ background: row.team.color }} />
      <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-9!" />
      <Link href={routes.studioPlayers(league, playerId, date)} className="group min-w-0">
        <span className="block text-body font-semibold text-fg group-hover:text-accent-fg">{row.name}</span>
        <span className="mt-0.5 block text-label text-fg-muted">
          {row.team.abbr}
          {row.position ? ` · ${row.position}` : ""} · {row.matchupLabel}
        </span>
      </Link>
      <span className="@3xl:order-1">{row.grade ? <GradeBadge grade={row.grade} /> : <span className="inline-block w-6" />}</span>
      <div className="col-span-3 col-start-3 flex flex-wrap items-center gap-x-3 gap-y-2 @3xl:contents">
        <FormTicks results={flags.map((hit) => (hit ? "over" : "under"))} />
        <span className="shrink-0 text-body tabular-nums @3xl:text-right">
          <span className="font-semibold text-fg">{formatPercent(record.hits / record.sample)}</span>
          <span className="ml-1 text-label text-fg-muted">
            {record.hits}/{record.sample}
          </span>
        </span>
        <span className="flex @3xl:order-2">
          <SlipButton league={league} row={row} playerId={playerId} stat={stat} hits={record.hits} sample={record.sample} />
        </span>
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
    <OddsButton saved={saved} onToggle={() => toggle(leg)} label={`${row.name} ${row.propLabel} at ${formatOdds(row.price)} ${row.book}`} className="shrink-0 px-2.5 py-1.5 text-label @3xl:w-full @3xl:justify-between">
      <span className="font-semibold">{row.propLabel}</span>
      <span className="flex items-center gap-1.5">
        <span className={oddsPrice}>{formatOdds(row.price)}</span>
        <BookBadge book={row.book} />
      </span>
    </OddsButton>
  );
}
