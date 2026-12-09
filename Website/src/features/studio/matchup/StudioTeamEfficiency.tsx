"use client";

import type { Game, StatWindow, TeamStatKey } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { rankBar } from "@/lib/research/studio/scoringEdge";
import { fieldLabel } from "../shared/styles";
import { StudioTeamRadar } from "./StudioTeamRadar";
import type { StudioTeamSlice } from "./studioDuel";

/** Below 384px of the card the name takes its own line over the figures and the bar. */
const ROW = "grid grid-cols-[minmax(0,1fr)_minmax(3rem,1fr)_minmax(0,1fr)] items-center gap-x-3 @sm:grid-cols-[5rem_minmax(0,1fr)_minmax(3rem,1.25fr)_minmax(0,1fr)]";

const BARS: { label: string; key: TeamStatKey; percent: boolean }[] = [
  { label: "Points", key: "pts", percent: false },
  { label: "FG%", key: "fgPct", percent: true },
  { label: "3P%", key: "fg3Pct", percent: true },
  { label: "Rebounds", key: "reb", percent: false },
  { label: "Assists", key: "ast", percent: false },
  { label: "Turnovers", key: "tov", percent: false },
  { label: "Pace", key: "pace", percent: false },
];

/** The radar and the side-by-side league ranks for one sample. */
export function StudioTeamEfficiency({
  game,
  awayTeam,
  homeTeam,
  sample,
  awayColor,
  homeColor,
}: {
  game: Game;
  awayTeam: StudioTeamSlice;
  homeTeam: StudioTeamSlice;
  sample: StatWindow;
  awayColor: string;
  homeColor: string;
}) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-6">
        <StudioTeamRadar
          awayAbbr={game.away.team.abbr}
          homeAbbr={game.home.team.abbr}
          away={awayTeam.profile[sample].radar}
          home={homeTeam.profile[sample].radar}
          awayColor={awayColor}
          homeColor={homeColor}
        />
        <div>
          <div className={`mb-2 ${ROW} ${fieldLabel}`}>
            <span className="hidden @sm:block" />
            <span className="text-right">{game.away.team.abbr}</span>
            <span />
            <span>{game.home.team.abbr}</span>
          </div>
          <div className="space-y-3">
            {BARS.map((bar) => (
              <EfficiencyRow key={bar.key} awayTeam={awayTeam} homeTeam={homeTeam} bar={bar} sample={sample} awayColor={awayColor} homeColor={homeColor} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EfficiencyRow({
  awayTeam,
  homeTeam,
  bar,
  sample,
  awayColor,
  homeColor,
}: {
  awayTeam: StudioTeamSlice;
  homeTeam: StudioTeamSlice;
  bar: (typeof BARS)[number];
  sample: StatWindow;
  awayColor: string;
  homeColor: string;
}) {
  const away = awayTeam.profile[sample].offense[bar.key];
  const home = homeTeam.profile[sample].offense[bar.key];
  if (away.value === 0 && home.value === 0) return null;
  const edge = rankBar(away.rank, home.rank);
  const color = edge?.side === "home" ? homeColor : awayColor;
  return (
    <div className={`${ROW} gap-y-1 text-body tabular-nums @sm:gap-y-0`}>
      <span className="col-span-3 text-label text-fg-muted @sm:col-span-1">{bar.label}</span>
      <span className="text-right whitespace-nowrap text-fg">
        {figure(away.value, bar.percent)} <span className="text-fg-subtle">#{away.rank}</span>
      </span>
      <div className="relative h-2 rounded-full bg-inset">
        {edge ? (
          <span
            className="absolute top-0 h-full rounded-full"
            style={{
              width: `${edge.width / 2}%`,
              background: color,
              ...(edge.side === "away" ? { right: "50%" } : { left: "50%" }),
            }}
          />
        ) : null}
      </div>
      <span className="whitespace-nowrap text-fg">
        <span className="text-fg-subtle">#{home.rank}</span> {figure(home.value, bar.percent)}
      </span>
    </div>
  );
}

function figure(value: number, percent: boolean): string {
  return percent ? `${formatAverage(value)}%` : formatAverage(value);
}
