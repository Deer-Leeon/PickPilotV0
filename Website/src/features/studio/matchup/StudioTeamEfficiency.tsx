"use client";

import type { Game, StatWindow, TeamStatKey } from "@/data/types";
import { formatAverage } from "@/lib/format";
import { rankBar } from "@/lib/research/studio/scoringEdge";
import { fieldLabel } from "../shared/styles";
import { StudioTeamRadar } from "./StudioTeamRadar";
import type { StudioTeamSlice } from "./studioDuel";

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
    <div className="@container mt-3">
      <div className="grid grid-cols-1 items-start gap-4 @2xl:grid-cols-12">
        <div className="@2xl:col-span-5">
          <StudioTeamRadar
            awayAbbr={game.away.team.abbr}
            homeAbbr={game.home.team.abbr}
            away={awayTeam.profile[sample].radar}
            home={homeTeam.profile[sample].radar}
            awayColor={awayColor}
            homeColor={homeColor}
          />
        </div>
        <div className="@2xl:col-span-7">
          <div className={`mb-1.5 grid grid-cols-[5.5rem_6.5rem_minmax(2rem,1fr)_6.5rem] items-center gap-2 ${fieldLabel}`}>
            <span />
            <span className="text-right">{game.away.team.abbr} · rank</span>
            <span />
            <span>rank · {game.home.team.abbr}</span>
          </div>
          <div className="space-y-2">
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
    <div className="grid grid-cols-[5.5rem_6.5rem_minmax(2rem,1fr)_6.5rem] items-center gap-2 text-body tabular-nums">
      <span className="text-label text-fg-muted">{bar.label}</span>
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
