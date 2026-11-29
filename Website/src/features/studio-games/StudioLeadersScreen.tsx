"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, LeaderRow, League, SlateDate } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { isTopGrade } from "@/lib/research/grades";
import { leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { formatOdds } from "@/lib/research/odds";
import { routes } from "@/lib/routes";
import { StudioDockedSlip } from "./StudioDockedSlip";
import { StudioShell } from "./StudioShell";
import { studioChoice, studioChoiceOn, studioDisplay } from "./StudioParts";
import { STUDIO_MARKETS, STUDIO_MARKET_LABELS, matchesMarket, rankStudioLeaders, type StudioMarket } from "./studioLeaders";
import { useStudioLeaders } from "./studioParams";

const WINDOWS: { id: LeaderWindow; label: string }[] = [
  { id: "l5", label: "L5" },
  { id: "l10", label: "L10" },
  { id: "season", label: "Season" },
];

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
  const [window, setWindow] = useState<LeaderWindow>("l10");
  const [market, setMarket] = useState<StudioMarket>("ALL");
  const [gradeA, setGradeA] = useState(false);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const ranked = rankStudioLeaders(
    rows.filter((row) => {
      if (row.kind !== "player" || row.price === 0 || row.date !== selectedDate) return false;
      if (gameId && row.gameId !== gameId) return false;
      if (!matchesMarket(row.category, market)) return false;
      if (gradeA && (!row.grade || !isTopGrade(row.grade))) return false;
      return needle === "" || row.name.toLowerCase().includes(needle);
    }),
    window,
  );

  return (
    <StudioShell league={league} active="leaders" dates={dates} selectedDate={selectedDate} onSelectDate={selectDate} slate={night} gameId={gameId} onSelectGame={selectGame} allGames>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#090C12] px-4 py-3">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
            <h2 className={cn(studioDisplay, "text-[22px] leading-none font-bold text-white uppercase")}>Hit-rate &amp; edge leaders</h2>
            <div className="flex flex-wrap items-center gap-2">
              <PillGroup label="Sample window">
                {WINDOWS.map((item) => (
                  <Pill key={item.id} pressed={window === item.id} onClick={() => setWindow(item.id)}>
                    {item.label}
                  </Pill>
                ))}
              </PillGroup>
              <PillGroup label="Market">
                {STUDIO_MARKETS.map((item) => (
                  <Pill key={item} pressed={market === item} onClick={() => setMarket(item)}>
                    {STUDIO_MARKET_LABELS[item]}
                  </Pill>
                ))}
              </PillGroup>
              <Pill pressed={gradeA} radio={false} onClick={() => setGradeA((value) => !value)}>
                Grade A
              </Pill>
              <div className="relative">
                <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-warm-muted">
                  <circle cx="7" cy="7" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10.2 10.2 L13 13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search players"
                  aria-label="Search players"
                  className="w-36 rounded-lg bg-white/[0.04] py-1.5 pr-2 pl-7 text-[12px] text-white outline-none placeholder:text-warm-muted"
                />
              </div>
            </div>
          </div>
          {ranked.length === 0 ? (
            <EmptyState className="mt-4" title="No matching props" description="Widen the market, the grade, or the search." />
          ) : (
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
              <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720]">
                {ranked.map((row, index) => (
                  <LeaderRowView key={row.id} league={league.id} row={row} rank={index + 1} window={window} date={dated} />
                ))}
              </ol>
            </div>
          )}
        </div>
        <StudioDockedSlip games={games} />
      </div>
    </StudioShell>
  );
}

function PillGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
      {children}
    </div>
  );
}

function Pill({ pressed, onClick, children, radio = true }: { pressed: boolean; onClick: () => void; children: string; radio?: boolean }) {
  return (
    <button
      type="button"
      role={radio ? "radio" : undefined}
      aria-checked={radio ? pressed : undefined}
      aria-pressed={radio ? undefined : pressed}
      onClick={onClick}
      className={cn("px-2 py-1 text-[12px]", pressed ? studioChoiceOn : cn(studioChoice, "text-zinc-200"))}
    >
      {children}
    </button>
  );
}

function LeaderRowView({ league, row, rank, window, date }: { league: string; row: LeaderRow; rank: number; window: LeaderWindow; date?: string }) {
  const record = leaderWindowRecord(row, window);
  const flags = window === "l5" ? row.lastFive : row.lastTen;
  const playerId = row.target.kind === "player" ? row.target.playerId : null;
  const stat = row.target.kind === "player" ? row.target.stat : null;
  if (!record || !playerId || !stat || row.line === null) return null;
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.02]">
      <span className="w-8 shrink-0 text-[13px] font-semibold text-zinc-400 tabular-nums">#{rank}</span>
      <span aria-hidden="true" className="h-8 w-[3px] shrink-0 rounded-full" style={{ background: row.team.color }} />
      <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-8!" />
      <Link href={routes.studioPlayers(league, playerId, date)} className="min-w-0 flex-1">
        <span className={cn(studioDisplay, "block truncate text-[16px] leading-none font-bold text-white uppercase")}>{row.name}</span>
        <span className="mt-1 block truncate text-[11px] text-zinc-400">
          {row.team.abbr}
          {row.position ? ` · ${row.position}` : ""} · {row.matchupLabel}
        </span>
      </Link>
      <span className="shrink-0 text-[12px] tabular-nums">
        <span className="font-semibold text-white">{row.propLabel}</span>
        <span className="ml-1.5 text-zinc-400">
          {formatOdds(row.price)} {row.book}
        </span>
      </span>
      <span className="flex shrink-0 gap-0.5" aria-hidden="true">
        {flags.map((hit, index) => (
          <span key={index} className={cn("h-3 w-1.5 rounded-[2px]", hit ? "bg-emerald-400" : "bg-rose-400/80")} />
        ))}
      </span>
      <span className="w-16 shrink-0 text-right text-[12px] tabular-nums">
        <span className="font-semibold text-white">{formatPercent(record.hits / record.sample)}</span>
        <span className="ml-1 text-zinc-400">({record.hits}/{record.sample})</span>
      </span>
      {row.grade ? <GradeBadge grade={row.grade} /> : <span className="w-6" />}
      <SlipButton league={league} row={row} playerId={playerId} stat={stat} hits={record.hits} sample={record.sample} />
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
    <button type="button" aria-pressed={saved} onClick={() => toggle(leg)} className={cn("shrink-0 px-2 py-1 text-[11px] tabular-nums", saved ? studioChoiceOn : cn(studioChoice, "text-zinc-200"))}>
      <span className={saved ? "font-semibold" : "font-semibold text-white"}>{row.propLabel}</span>
      <span className={saved ? "ml-1.5" : "ml-1.5 text-zinc-400"}>{formatOdds(row.price)}</span>
    </button>
  );
}
