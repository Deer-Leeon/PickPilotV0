"use client";

import { useState } from "react";
import Link from "next/link";
import type { Game, GameLineOffer, InjuryReportEntry, StatWindow, TeamStatKey } from "@/data/types";
import { offerLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatAverage, shortName } from "@/lib/format";
import { routes } from "@/lib/routes";
import { compactDerivativeLabel, trendHitLabel } from "./altLineLabel";
import { readBoost } from "./boostMatch";
import { bettingTrends } from "./matchupSignals";
import { rankBar } from "./scoringEdge";
import { studioAccent } from "./studioAccent";
import { StudioScoringStrip } from "./StudioScoringStrip";
import { StudioTeamRadar } from "./StudioTeamRadar";
import { SchemeCard } from "./StudioSignals";
import type { StudioTeamSlice } from "./studioDuel";
import { studioChoice, studioChoiceOn, studioDisplay } from "./StudioParts";

const WINDOWS: { id: StatWindow; label: string }[] = [
  { id: "l3", label: "L3" },
  { id: "l5", label: "L5" },
  { id: "season", label: "Season" },
];

const BARS: { label: string; key: TeamStatKey; percent: boolean }[] = [
  { label: "PTS", key: "pts", percent: false },
  { label: "FG%", key: "fgPct", percent: true },
  { label: "3P%", key: "fg3Pct", percent: true },
  { label: "REB", key: "reb", percent: false },
  { label: "AST", key: "ast", percent: false },
  { label: "TOV", key: "tov", percent: false },
  { label: "PACE", key: "pace", percent: false },
];

const card = "rounded-xl border border-white/[0.08] bg-[#131720] p-3";
const heading = cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase");

/** Season efficiency, the posted half and quarter lines, and the injury report. */
export function StudioAltLines({
  league,
  game,
  awayTeam,
  homeTeam,
  derivatives,
  spread,
  total,
  date,
  awayInjuries,
  homeInjuries,
  players,
}: {
  league: string;
  game: Game;
  awayTeam: StudioTeamSlice | null;
  homeTeam: StudioTeamSlice | null;
  derivatives: readonly GameLineOffer[];
  spread: readonly GameLineOffer[];
  total: readonly GameLineOffer[];
  date?: string;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  players: readonly { id: string; name: string }[];
}) {
  const [sample, setSample] = useState<StatWindow>("season");
  const trends = bettingTrends(game, spread, total, derivatives);
  const awayColor = studioAccent(game.away.team);
  const homeColor = studioAccent(game.home.team);
  return (
    <div className="flex h-full min-h-0 flex-col">
    <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 xl:grid-cols-2">
      <div className="flex flex-col gap-4">
      {awayTeam && homeTeam ? (
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <h2 className={heading}>Team efficiency & playstyle</h2>
            <div className="flex rounded-full bg-white/[0.04] p-0.5 text-[11px]">
              {WINDOWS.map((entry) => (
                <button key={entry.id} type="button" aria-pressed={sample === entry.id} onClick={() => setSample(entry.id)} className={cn("rounded-full px-2.5 py-1", sample === entry.id ? "bg-white/10 text-white" : "text-warm-muted")}>
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <StudioTeamRadar
                awayAbbr={game.away.team.abbr}
                homeAbbr={game.home.team.abbr}
                away={awayTeam.profile[sample].radar}
                home={homeTeam.profile[sample].radar}
                awayColor={awayColor}
                homeColor={homeColor}
              />
            </div>
            <div className="lg:col-span-7">
              <div className="mb-1 flex items-center gap-2 text-[10px] tracking-[0.14em] text-warm-muted uppercase">
                <span className="w-9 shrink-0" />
                <span className="w-[6.5rem] shrink-0 text-right">{game.away.team.abbr}</span>
                <span className="min-w-8 flex-1" />
                <span className="w-[6.5rem] shrink-0">{game.home.team.abbr}</span>
              </div>
              <div className="space-y-1.5">
                {BARS.map((bar) => (
                  <EfficiencyRow key={bar.key} game={game} awayTeam={awayTeam} homeTeam={homeTeam} bar={bar} sample={sample} />
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}
      {awayTeam && homeTeam ? (
        <div className="flex min-h-0 flex-1 flex-col">
        <SchemeCard
          league={league}
          date={date}
          away={awayTeam.profile[sample]}
          home={homeTeam.profile[sample]}
          awayAbbr={game.away.team.abbr}
          homeAbbr={game.home.team.abbr}
          awayColor={awayColor}
          homeColor={homeColor}
        />
        </div>
      ) : null}
      </div>
      <div className="flex flex-col gap-4">
        <section className={card}>
          <h2 className={heading}>Period lines & betting trends</h2>
          <div className="mt-3 space-y-2">
            <PeriodPair league={league} game={game} label="1st half" offers={ordered(derivatives, "h1_spread", ["away", "home"])} />
            <PeriodPair league={league} game={game} label="1st quarter" offers={ordered(derivatives, "q1_total", ["over", "under"])} />
          </div>
          {trends.length > 0 ? (
            <>
              <div className="my-2 h-px bg-white/10" />
              <ul className="grid grid-cols-2 gap-2">
                {trends.map((trend) => (
                  <li key={trend} className="rounded-lg bg-white/[0.04] px-2.5 py-2 text-xs text-zinc-200 tabular-nums">
                    {trend}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
        <section className={cn(card, "flex-1")}>
          <h2 className={heading}>Injury impact & usage boosts</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InjurySide league={league} date={date} abbr={game.away.team.abbr} injuries={awayInjuries} players={players} />
            <InjurySide league={league} date={date} abbr={game.home.team.abbr} injuries={homeInjuries} players={players} />
          </div>
        </section>
      </div>
    </div>
    {awayTeam && homeTeam ? <StudioScoringStrip game={game} awayTeam={awayTeam} homeTeam={homeTeam} sample={sample} spread={spread} /> : null}
    </div>
  );
}

function EfficiencyRow({
  game,
  awayTeam,
  homeTeam,
  bar,
  sample,
}: {
  game: Game;
  awayTeam: StudioTeamSlice;
  homeTeam: StudioTeamSlice;
  bar: (typeof BARS)[number];
  sample: StatWindow;
}) {
  const away = awayTeam.profile[sample].offense[bar.key];
  const home = homeTeam.profile[sample].offense[bar.key];
  if (away.value === 0 && home.value === 0) return null;
  const edge = rankBar(away.rank, home.rank);
  const color = edge?.side === "home" ? studioAccent(game.home.team) : studioAccent(game.away.team);
  return (
    <div className="flex items-center gap-2 text-[13px] tabular-nums">
      <span className="w-9 shrink-0 tracking-[0.12em] text-warm-muted uppercase">{bar.label}</span>
      <span className="w-[6.5rem] shrink-0 text-right whitespace-nowrap text-warm">
        {figure(away.value, bar.percent)} · #{away.rank}
      </span>
      <div className="relative h-3 min-w-8 flex-1">
        <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-white/15" />
        {edge ? (
          <span
            className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full"
            style={{
              width: `${edge.width / 2}%`,
              background: color,
              boxShadow: `0 0 10px ${color}55`,
              ...(edge.side === "away" ? { right: "50%" } : { left: "50%" }),
            }}
          />
        ) : null}
      </div>
      <span className="w-[6.5rem] shrink-0 whitespace-nowrap text-warm">
        #{home.rank} · {figure(home.value, bar.percent)}
      </span>
    </div>
  );
}

function ordered(offers: readonly GameLineOffer[], market: GameLineOffer["market"], sides: readonly string[]): GameLineOffer[] {
  return sides.flatMap((side) => offers.filter((offer) => offer.market === market && offer.side === side && offer.price !== 0));
}

function PeriodPair({ league, game, label, offers }: { league: string; game: Game; label: string; offers: readonly GameLineOffer[] }) {
  if (offers.length === 0) return null;
  return (
    <div>
      <p className="text-[10px] tracking-[0.14em] text-warm-muted uppercase">{label}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {offers.map((offer) => (
          <DerivativeButton key={offer.id} league={league} game={game} offer={offer} />
        ))}
      </div>
    </div>
  );
}

function DerivativeButton({ league, game, offer }: { league: string; game: Game; offer: GameLineOffer }) {
  const { legs, toggle } = useSlip();
  const leg = offerLeg(league, game, offer);
  const saved = legs.some((item) => item.id === leg.id);
  const hit = trendHitLabel(offer.trend);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(leg)}
      className={cn(
        "px-2 py-1.5 text-left",
        saved ? studioChoiceOn : cn(studioChoice, "text-warm"),
      )}
    >
      <span className="block text-[13px] leading-tight tabular-nums">{compactDerivativeLabel(offer)}</span>
      {hit ? <span className={cn("mt-0.5 block text-[10px] tabular-nums", saved ? "text-amber-200/80" : "text-warm-muted")}>{hit}</span> : null}
    </button>
  );
}

function InjurySide({
  league,
  date,
  abbr,
  injuries,
  players,
}: {
  league: string;
  date?: string;
  abbr: string;
  injuries: readonly InjuryReportEntry[];
  players: readonly { id: string; name: string }[];
}) {
  if (injuries.length === 0) return null;
  const names = players.map((player) => player.name);
  return (
    <div>
      <p className="text-[11px] tracking-[0.14em] text-warm-muted">{abbr}</p>
      <ul className="mt-2 space-y-3">
        {injuries.map((entry) => {
          const reading = entry.impactNote ? readBoost(entry.impactNote, names) : null;
          const beneficiary = reading?.name ? players.find((player) => player.name === reading.name) : null;
          return (
            <li key={entry.id} className="flex items-center justify-between gap-3 text-xs">
              <p className="min-w-0 leading-snug text-zinc-200">
                {shortName(entry.playerName)} · {entry.status} · <span className="text-warm-muted">{entry.injury}</span>
              </p>
              {reading?.arrow && beneficiary ? (
                <Link href={playerHref(league, beneficiary.id, date)} className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 whitespace-nowrap text-emerald-300 hover:bg-emerald-500/25">
                  {reading.arrow}
                </Link>
              ) : entry.impactNote ? (
                <p className="shrink-0 text-emerald-300">{reading?.arrow ?? entry.impactNote}</p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function playerHref(league: string, playerId: string, date?: string): string {
  return routes.studioPlayers(league, playerId, date);
}

function figure(value: number, percent: boolean): string {
  return percent ? `${formatAverage(value)}%` : formatAverage(value);
}
