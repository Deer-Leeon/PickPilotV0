"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { RuledOutChips } from "@/components/research/RuledOutChips";
import { SlateOddsCell } from "@/components/research/SlateOddsCell";
import type { Game, GameTeam, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import type { LinePath } from "@/lib/research/linePath";
import { formatWinPercent } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { WinPredictorSide } from "@/lib/research/studio/mockupWin";
import { LinePathCaptionRow } from "../shared/LinePathMark";
import { studioCardOddsLook } from "../shared/OddsButton";
import { RankedName } from "../shared/RankedName";
import { fieldLabel, teamName } from "../shared/styles";

type ClubSide = "away" | "home";

/** The club once, at the top of its Odds column. The logo matches the three-line name block. */
export function OddsClubIdentity({
  team,
  injuries,
  note,
  win,
  side,
}: {
  team: GameTeam;
  injuries: readonly InjuryReportEntry[];
  note: string | null;
  win: WinPredictorSide | null;
  side: ClubSide;
}) {
  const home = side === "home";
  return (
    <div
      {...flashKey(standOutTargets.team(team.team.id))}
      className={cn("relative z-0 flex min-w-0 items-start gap-2", home && "flex-row-reverse text-right")}
    >
      <TeamLogo team={team.team} className="size-16!" />
      <div className="min-w-0 flex-1">
        <div className={cn("flex items-start gap-2", home && "flex-row-reverse")}>
          <p className={cn(teamName, "min-w-0 flex-1 text-fg")}>
            <RankedName rank={team.rank} name={team.team.fullName} />
          </p>
          {win ? <p className="shrink-0 text-title font-semibold tabular-nums text-fg">{formatWinPercent(win.percent)}</p> : null}
        </div>
        <div className={cn("mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1", home && "justify-end")}>
          <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
          {typeof team.score === "number" ? <span className="text-label font-semibold text-fg tabular-nums">{team.score}</span> : null}
          <RuledOutChips injuries={injuries} />
        </div>
        {note ? <p className="mt-0.5 text-caption text-fg-muted">{note}</p> : null}
      </div>
    </div>
  );
}

/** One club's spread, moneyline, and total, in a row under its name. */
export function OddsClubPrices({
  league,
  game,
  path,
  side,
}: {
  league: string;
  game: Game;
  path: LinePath;
  side: ClubSide;
}) {
  if (!game.markets) {
    return (
      <p {...flashKey(standOutTargets.line(game.id))} className="mt-4 text-body text-fg-muted">
        No line was saved before tip.
      </p>
    );
  }
  const total = side === "away" ? "over" : "under";
  const captions = path.captions;
  return (
    <div className="mt-4">
      <div className="grid grid-cols-3 gap-x-1.5">
        <p className={cn(fieldLabel, "text-center")}>Spread</p>
        <p className={cn(fieldLabel, "text-center")}>Moneyline</p>
        <p className={cn(fieldLabel, "text-center")}>Total</p>
      </div>
      <div className="mt-1.5 grid grid-cols-3 items-stretch gap-1.5 [&_button]:h-full [&_button]:w-full">
        <PriceCell league={league} game={game} market="spread" side={side} />
        <PriceCell league={league} game={game} market="moneyline" side={side} />
        <PriceCell league={league} game={game} market="total" side={total} />
      </div>
      {captions ? (
        <LinePathCaptionRow
          spread={captions.spread[side]}
          moneyline={captions.moneyline[side]}
          total={captions.total[total]}
          layout="stack"
        />
      ) : null}
    </div>
  );
}

function PriceCell({
  league,
  game,
  market,
  side,
}: {
  league: string;
  game: Game;
  market: "spread" | "moneyline" | "total";
  side: "away" | "home" | "over" | "under";
}) {
  return (
    <span className="relative z-10 flex min-w-0">
      <SlateOddsCell league={league} game={game} market={market} side={side} layout="stack" look={studioCardOddsLook} />
    </span>
  );
}
