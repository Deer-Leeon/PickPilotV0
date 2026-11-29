"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { StatWindow, TeamProfile } from "@/data/types";
import { cn } from "@/lib/cn";
import { buildStatBarRows, type MatchupDirection, type StatBarRow } from "@/lib/research/matchup";

interface CourtStatBarsProps {
  awayAbbr: string;
  homeAbbr: string;
  away: TeamProfile;
  home: TeamProfile;
  seasonLabel: string;
}

/** Offense against defense, in the court's place. The longer bar is the better rank. */
export function CourtStatBars({ awayAbbr, homeAbbr, away, home, seasonLabel }: CourtStatBarsProps) {
  const [window, setWindow] = useState<StatWindow>("season");
  const [direction, setDirection] = useState<MatchupDirection>("awayOffense");
  const rows = buildStatBarRows(away[window], home[window], direction);
  const awayRole = direction === "awayOffense" ? "offense" : "defense";
  const homeRole = direction === "awayOffense" ? "defense" : "offense";

  return (
    <section className="flex h-full min-h-64 flex-col rounded-xl border border-white/10 bg-[#11141B]/85 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Matchup direction" className="flex min-w-0 gap-0.5 rounded-full bg-white/5 p-0.5">
          <DirectionButton pressed={direction === "awayOffense"} tone="away" onClick={() => setDirection("awayOffense")}>
            {`${awayAbbr} offense`}
          </DirectionButton>
          <DirectionButton pressed={direction === "homeOffense"} tone="home" onClick={() => setDirection("homeOffense")}>
            {`${homeAbbr} offense`}
          </DirectionButton>
        </div>
        <SegmentedControl
          label="Stat window"
          value={window}
          onChange={setWindow}
          options={[
            { value: "l3", label: "L3" },
            { value: "l5", label: "L5" },
            { value: "season", label: seasonLabel },
          ]}
        />
      </div>
      <p className="mt-2 font-mono text-[10px] tracking-[0.12em] text-warm-muted">
        <span className="text-amber-300">{awayAbbr}</span> {awayRole}
        <span className="px-1.5 text-white/25">·</span>
        <span className="text-emerald-300">{homeAbbr}</span> {homeRole}
      </p>
      <ol className="mt-3 flex min-h-0 flex-1 flex-col justify-between gap-3 overflow-y-auto">
        {rows.map((row) => (
          <BarRow key={row.key} row={row} />
        ))}
      </ol>
    </section>
  );
}

function DirectionButton({
  pressed,
  tone,
  onClick,
  children,
}: {
  pressed: boolean;
  tone: "away" | "home";
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={pressed}
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 font-mono text-[11px] transition",
        pressed
          ? tone === "away"
            ? "bg-amber-500/15 text-amber-100"
            : "bg-emerald-500/15 text-emerald-100"
          : "text-warm-muted hover:text-warm",
      )}
    >
      {children}
    </button>
  );
}

function BarRow({ row }: { row: StatBarRow }) {
  return (
    <li>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-baseline gap-3">
        <SideFigure display={row.away.display} rank={row.away.rank} lead={row.advantage === "away"} tone="away" align="left" />
        <span className="font-mono text-[10px] tracking-[0.16em] text-warm-muted">{row.label.toUpperCase()}</span>
        <SideFigure display={row.home.display} rank={row.home.rank} lead={row.advantage === "home"} tone="home" align="right" />
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        <Meter pct={row.away.barPct} lead={row.advantage === "away"} tone="away" align="left" />
        <Meter pct={row.home.barPct} lead={row.advantage === "home"} tone="home" align="right" />
      </div>
    </li>
  );
}

function SideFigure({
  display,
  rank,
  lead,
  tone,
  align,
}: {
  display: string;
  rank: number;
  lead: boolean;
  tone: "away" | "home";
  align: "left" | "right";
}) {
  const color = tone === "away" ? "text-amber-300" : "text-emerald-300";
  return (
    <span className={cn("font-mono text-sm tabular-nums", align === "right" && "text-right", lead ? cn("font-semibold", color) : "text-warm-muted")}>
      {align === "right" && Number.isFinite(rank) ? <Rank rank={rank} lead={lead} tone={tone} /> : null}
      {align === "right" ? <span className="ml-1.5">{display}</span> : display}
      {align === "left" && Number.isFinite(rank) ? <Rank rank={rank} lead={lead} tone={tone} className="ml-1.5" /> : null}
    </span>
  );
}

function Rank({ rank, lead, tone, className }: { rank: number; lead: boolean; tone: "away" | "home"; className?: string }) {
  return (
    <span className={cn("text-[10px]", lead ? (tone === "away" ? "text-amber-200/80" : "text-emerald-200/80") : "text-warm-muted/70", className)}>
      #{rank}
    </span>
  );
}

function Meter({ pct, lead, tone, align }: { pct: number; lead: boolean; tone: "away" | "home"; align: "left" | "right" }) {
  return (
    <span className={cn("flex h-1.5 overflow-hidden rounded-full bg-white/10", align === "left" && "justify-end")}>
      <span
        className={cn(
          "h-full rounded-full",
          lead
            ? tone === "away"
              ? "bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.75)]"
              : "bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.7)]"
            : "bg-white/25",
        )}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}
