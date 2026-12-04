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
    <section className="flex min-h-64 flex-col rounded-xl bg-panel/85 px-4 py-3 @5xl:h-full">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="radiogroup" aria-label="Matchup direction" className="flex min-w-0 gap-0.5 rounded-full bg-tint p-0.5">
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
      <p className="mt-2 text-caption text-fg-muted">
        <span className="text-away">{awayAbbr}</span> {awayRole}
        <span className="px-1.5 text-fg-faint">·</span>
        <span className="text-good-fg">{homeAbbr}</span> {homeRole}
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
        "rounded-full px-3 py-1 text-label transition",
        pressed
          ? tone === "away"
            ? "bg-accent-soft text-accent-fg"
            : "bg-good/15 text-good-pale"
          : "text-fg-muted hover:text-fg",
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
        <span className="text-caption text-fg-muted">{row.label}</span>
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
  const color = tone === "away" ? "text-away" : "text-good-fg";
  return (
    <span className={cn("font-mono text-body tabular-nums", align === "right" && "text-right", lead ? cn("font-semibold", color) : "text-fg-muted")}>
      {align === "right" && Number.isFinite(rank) ? <Rank rank={rank} lead={lead} tone={tone} /> : null}
      {align === "right" ? <span className="ml-1.5">{display}</span> : display}
      {align === "left" && Number.isFinite(rank) ? <Rank rank={rank} lead={lead} tone={tone} className="ml-1.5" /> : null}
    </span>
  );
}

function Rank({ rank, lead, tone, className }: { rank: number; lead: boolean; tone: "away" | "home"; className?: string }) {
  return (
    <span className={cn("text-caption", lead ? (tone === "away" ? "text-away/80" : "text-good-pale/80") : "text-fg-subtle", className)}>
      #{rank}
    </span>
  );
}

function Meter({ pct, lead, tone, align }: { pct: number; lead: boolean; tone: "away" | "home"; align: "left" | "right" }) {
  return (
    <span className={cn("flex h-1.5 overflow-hidden rounded-full bg-control", align === "left" && "justify-end")}>
      <span
        className={cn(
          "h-full rounded-full",
          lead
            ? tone === "away"
              ? "bg-away shadow-glow-away"
              : "bg-good shadow-glow-home"
            : "bg-control-hover",
        )}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}
