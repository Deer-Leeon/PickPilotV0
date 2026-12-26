"use client";

import { Fragment, type ReactNode } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { TeamWash } from "@/components/media/TeamWash";
import { RuledOutChips } from "@/components/research/RuledOutChips";
import type { Game, GameTeam, InjuryReportEntry } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { LinePath } from "@/lib/research/linePath";
import { SlateOddsCell } from "@/components/research/SlateOddsCell";
import { LinePathCaptionRow, LinePathNote } from "./LinePathMark";
import { studioCardOddsLook, studioOddsLook } from "./OddsButton";
import { RankedName } from "./RankedName";
import { fieldLabel, sectionTitle, teamName } from "./styles";

/**
 * The one column template of the slate table. The price columns have a fixed
 * width, so Spread, Moneyline and Total line up across every game and under
 * the board's header. Below the container width the slate stacks instead.
 */
const SLATE_COLUMNS = "@3xl:grid-cols-[minmax(0,1fr)_repeat(3,7.5rem)]";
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
  footer,
  notes,
  path,
}: {
  league: string;
  game: Game;
  awayInjuries: readonly InjuryReportEntry[];
  homeInjuries: readonly InjuryReportEntry[];
  labels: boolean;
  /** `card` is one matchup, with the same fixed price columns as the board. */
  layout?: "board" | "card";
  /** Sits on the label row, in the team column, so the markets do not take a row of their own. */
  title?: string;
  /**
   * On the matchup card only. It spans the card, under both clubs.
   */
  footer?: ReactNode;
  /** Matchup card only: conference rank, home, and road under each club. Games leaves this out. */
  notes?: { away: string | null; home: string | null };
  /** Matchup card only: the open under each price, or the one line when the saves cannot be compared. */
  path?: LinePath;
}) {
  const teams = [
    { team: game.away, injuries: awayInjuries, side: "away", total: "over", note: notes?.away ?? null },
    { team: game.home, injuries: homeInjuries, side: "home", total: "under", note: notes?.home ?? null },
  ] as const;

  const card = layout === "card";
  const look = card ? studioCardOddsLook : studioOddsLook;
  const priceCell = "relative z-10 flex [&_button]:pointer-events-auto";
  const captions = card ? (path?.captions ?? null) : null;
  const pathNote = card ? (path?.note ?? null) : null;
  const openOf = (market: "spread" | "moneyline" | "total", side: "away" | "home" | "over" | "under") => {
    if (!captions) return null;
    if (market === "spread" && (side === "away" || side === "home")) return captions.spread[side];
    if (market === "moneyline" && (side === "away" || side === "home")) return captions.moneyline[side];
    if (market === "total" && (side === "over" || side === "under")) return captions.total[side];
    return null;
  };
  if (!game.markets) {
    return (
      <div className={card ? "flex flex-col gap-4 px-5 py-5" : "flex flex-col gap-4 px-4 py-4"}>
        {teams.map(({ team, injuries, side, note }) => (
          <TeamLine key={side} team={team} injuries={injuries} note={card ? note : null} />
        ))}
        <p {...flashKey(standOutTargets.line(game.id))} className="text-body text-fg-muted">
          No line was saved before tip.
        </p>
        {footer}
      </div>
    );
  }
  return (
    <div className="@container">
      <div className={cn(card ? "flex flex-col gap-4 px-5 pt-5 pb-5 @3xl:hidden" : cn(STACK, "gap-4 py-4"))}>
        {title ? <h3 className={sectionTitle}>{title}</h3> : null}
        {labels ? (
          <StackLabels />
        ) : (
          <div className="sm:hidden">
            <StackLabels />
          </div>
        )}
        {teams.map(({ team, injuries, side, total, note }) => (
          <div key={side}>
            <TeamLine team={team} injuries={injuries} note={card ? note : null} />
            <div className={cn(PHONE_PRICES, "relative z-10 mt-3 [&_button]:pointer-events-auto")}>
              <SlateOddsCell league={league} game={game} market="spread" side={side} layout="stack" look={look} />
              <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="stack" look={look} />
              <SlateOddsCell league={league} game={game} market="total" side={total} layout="stack" look={look} />
            </div>
            {captions ? (
              <LinePathCaptionRow spread={openOf("spread", side)} moneyline={openOf("moneyline", side)} total={openOf("total", total)} layout="stack" />
            ) : null}
          </div>
        ))}
        <LinePathNote text={pathNote} />
        {footer}
      </div>
      <div
        className={cn(
          card ? cn(TABLE, "items-center gap-y-3 py-4") : cn(TABLE, "gap-y-3 py-4"),
        )}
      >
        {labels ? <TableLabels title={title} /> : null}
        {teams.map(({ team, injuries, side, total, note }) => (
          <Fragment key={side}>
            <TeamLine team={team} injuries={injuries} note={card ? note : null} />
            {card ? (
              <div className="col-span-3 grid grid-cols-3 items-stretch gap-x-3 self-center [&_button]:h-full [&_button]:w-full">
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="spread" side={side} layout="row" look={look} />
                </span>
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="row" look={look} />
                </span>
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="total" side={total} layout="row" look={look} />
                </span>
              </div>
            ) : (
              <>
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="spread" side={side} layout="row" look={look} />
                </span>
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="moneyline" side={side} layout="row" look={look} />
                </span>
                <span className={priceCell}>
                  <SlateOddsCell league={league} game={game} market="total" side={total} layout="row" look={look} />
                </span>
              </>
            )}
            {captions ? (
              <LinePathCaptionRow spread={openOf("spread", side)} moneyline={openOf("moneyline", side)} total={openOf("total", total)} layout="table" />
            ) : null}
          </Fragment>
        ))}
        {pathNote ? (
          <div className="col-span-4 min-w-0">
            <LinePathNote text={pathNote} />
          </div>
        ) : null}
        {footer ? <div className="col-span-4 min-w-0">{footer}</div> : null}
      </div>
    </div>
  );
}

function TeamLine({ team, injuries, note }: { team: GameTeam; injuries: readonly InjuryReportEntry[]; note: string | null }) {
  return (
    <div {...flashKey(standOutTargets.team(team.team.id))} className="relative z-0 flex min-w-0 items-center gap-3 self-stretch">
      <TeamWash color={team.team.color} bleed row />
      <TeamLogo team={team.team} className="size-9!" />
      {/* The name has its line to itself, so a long one never pushes the record down on only some rows. */}
      <div className="min-w-0">
        <p className={cn(teamName, "text-fg")}>
          {team.rank != null ? <RankedName rank={team.rank} name={team.team.fullName} /> : team.team.fullName}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
          {typeof team.score === "number" ? <span className="text-label font-semibold text-fg tabular-nums">{team.score}</span> : null}
          <RuledOutChips injuries={injuries} />
        </div>
        {note ? <p className="mt-0.5 text-caption text-fg-muted">{note}</p> : null}
      </div>
    </div>
  );
}
