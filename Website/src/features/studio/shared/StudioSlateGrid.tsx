"use client";

import { Fragment } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { RuledOutChips } from "@/components/research/RuledOutChips";
import type { Game, GameTeam, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { SlateOddsCell } from "@/components/research/SlateOddsCell";
import { studioCardOddsLook, studioOddsLook } from "./OddsButton";
import { fieldLabel, sectionTitle, teamName } from "./styles";

/**
 * The one column template of the slate table. The price columns have a fixed
 * width, so Spread, Moneyline and Total line up across every game and under
 * the board's header. Below the container width the slate stacks instead.
 */
const SLATE_COLUMNS = "@3xl:grid-cols-[minmax(0,1fr)_repeat(3,7.5rem)]";
/** One card has no board to line up with, so the three prices share the row instead of sitting in a cluster at the edge. */
const CARD_COLUMNS = "@3xl:grid-cols-[minmax(14rem,1.4fr)_repeat(3,minmax(7.5rem,1fr))]";
const TABLE = cn("hidden items-stretch gap-x-3 px-5 @3xl:grid", SLATE_COLUMNS);
const STACK = "flex flex-col px-4 @3xl:hidden";
const PHONE_PRICES = "grid grid-cols-3 items-stretch gap-1.5 [&_button]:h-full [&_button]:w-full";

const MARKET_LABELS = ["Spread", "Moneyline", "Total"] as const;

/**
 * The legend and the three market labels, for the board's sticky header or the
 * top of one game's grid. It measures its own width, as the grid does.
 */
export function StudioSlateHeader({ className }: { className?: string }) {
  return (
    <div className={cn("@container", className)}>
      <div className={STACK}>
        <StackLabels />
      </div>
      <div className={TABLE}>
        <TableLabels />
      </div>
    </div>
  );
}

/** On a narrow card the legend takes its own line over the three price columns. */
function StackLabels() {
  return (
    <div className={PHONE_PRICES}>
      <MarketLabels />
    </div>
  );
}

/** In the table the market labels sit over the three price columns. A title takes the empty cell on their left. */
function TableLabels({ title }: { title?: string }) {
  return (
    <>
      {title ? <h3 className={sectionTitle}>{title}</h3> : <span />}
      <MarketLabels />
    </>
  );
}

function MarketLabels() {
  return MARKET_LABELS.map((label) => (
    <span key={label} className={cn(fieldLabel, "text-center")}>
      {label}
    </span>
  ));
}

/**
 * Away and home rows with the posted spread, moneyline, and total. With
 * `labels` the grid carries its own header; a board with a sticky header
 * leaves it out. On a narrow card each team takes a row with its prices under it.
 */
export function StudioSlateGrid({
  league,
  game,
  awayInjuries,
  homeInjuries,
  labels,
  layout = "board",
  title,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  labels: boolean;
  /** `card` gives one matchup's lines even columns. The board keeps its fixed price columns. */
  layout?: "board" | "card";
  /** Sits on the label row, in the team column, so the markets do not take a row of their own. */
  title?: string;
}) {
  const teams = [
    { team: game.away, injuries: awayInjuries, side: "away", total: "over" },
    { team: game.home, injuries: homeInjuries, side: "home", total: "under" },
  ] as const;

  const card = layout === "card";
  const look = card ? studioCardOddsLook : studioOddsLook;
  return (
    <div className="@container">
      <div className={cn(card ? "flex flex-col gap-4 px-5 pt-5 pb-5 @3xl:hidden" : cn(STACK, "gap-4 py-4"))}>
        {title ? <h3 className={sectionTitle}>{title}</h3> : null}
        {labels ? <StackLabels /> : null}
        {teams.map(({ team, injuries, side, total }) => (
          <div key={side}>
            <TeamLine team={team} injuries={injuries} />
            <div className={cn(PHONE_PRICES, "relative z-10 mt-3 [&_button]:pointer-events-auto")}>
              <SlateOddsCell league={league} game={game} market="spread" side={side} layout="stack" look={look} />
              <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="stack" look={look} />
              <SlateOddsCell league={league} game={game} market="total" side={total} layout="stack" look={look} />
            </div>
          </div>
        ))}
      </div>
      <div
        className={cn(
          card
            ? cn("hidden items-stretch gap-x-6 gap-y-4 px-5 pt-5 pb-5 @3xl:grid [&_button]:h-full [&_button]:w-full", CARD_COLUMNS)
            : cn(TABLE, "gap-y-3 py-4"),
        )}
      >
        {labels ? <TableLabels title={title} /> : null}
        {teams.map(({ team, injuries, side, total }) => (
          <Fragment key={side}>
            <TeamLine team={team} injuries={injuries} />
            <span className="relative z-10 flex [&_button]:pointer-events-auto">
              <SlateOddsCell league={league} game={game} market="spread" side={side} layout="row" look={look} />
            </span>
            <span className="relative z-10 flex [&_button]:pointer-events-auto">
              <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="row" look={look} />
            </span>
            <span className="relative z-10 flex [&_button]:pointer-events-auto">
              <SlateOddsCell league={league} game={game} market="total" side={total} layout="row" look={look} />
            </span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function TeamLine({ team, injuries }: { team: GameTeam; injuries: readonly InjuryReportEntry[] }) {
  return (
    <div {...flashKey(standOutTargets.team(team.team.id))} className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="h-9 w-1 shrink-0 rounded-full" style={{ background: team.team.color }} />
      <TeamLogo team={team.team} className="size-9!" />
      {/* The name has its line to itself, so a long one never pushes the record down on only some rows. */}
      <div className="min-w-0">
        <p className={cn(teamName, "text-fg")}>{team.team.fullName}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
          <RuledOutChips injuries={injuries} />
        </p>
      </div>
    </div>
  );
}
