import type { ReactNode } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { MatchupWash } from "@/components/media/TeamWash";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { SlateOddsCell, type SlateCellLook } from "@/components/research/SlateOddsCell";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord, formatTipTime } from "@/lib/format";
import { travelLine } from "@/lib/map/flightTip";
import { MapTeamLine, MapTripLine } from "./MapGameLines";
import { MiniFlight } from "./MiniFlight";

/** The chosen game, centered under the map: the teams, the lines, the trip, and Research matchup. */
export function MapGameCard({
  game,
  matchupHref,
  className,
  league,
  look,
  compact = false,
  age,
}: {
  game: Game;
  matchupHref: string;
  className?: string;
  /** When set, the card shows this game's spread, moneyline and total. */
  league?: string;
  look?: SlateCellLook;
  /** A shorter card, for the one that sits on the map. */
  compact?: boolean;
  /** How long ago the prices were confirmed. */
  age?: ReactNode;
}) {
  const travel = travelLine(game);
  const prices = league && look ? <OddsGrid league={league} game={game} look={look} compact={compact} /> : null;
  if (compact) {
    return (
      <article aria-label="Chosen game" className={cn("mx-auto w-full max-w-[34rem] rounded-xl bg-card/90 p-2 shadow-2xl backdrop-blur-md", className)}>
        {league && look ? (
          <div className="grid grid-cols-[minmax(0,1fr)_5.75rem_5.75rem_5.75rem] items-center gap-x-1 gap-y-1 [&_button]:h-full [&_button]:w-full [&_button]:max-w-none">
            <p className="text-caption text-fg-muted tabular-nums">
              {formatTipTime(game.startsAt)}
              {game.network ? ` · ${game.network}` : ""}
            </p>
            <OddsLabel>Spread</OddsLabel>
            <OddsLabel>Moneyline</OddsLabel>
            <OddsLabel>Total</OddsLabel>
            <MapTeamLine team={game.away.team} record={formatRecord(game.away.record)} />
            <SlateOddsCell league={league} game={game} market="spread" side="away" layout="stack" look={look} />
            <SlateOddsCell league={league} game={game} market="moneyline" side="away" layout="stack" look={look} />
            <SlateOddsCell league={league} game={game} market="total" side="over" layout="stack" look={look} />
            <MapTeamLine team={game.home.team} record={formatRecord(game.home.record)} />
            <SlateOddsCell league={league} game={game} market="spread" side="home" layout="stack" look={look} />
            <SlateOddsCell league={league} game={game} market="moneyline" side="home" layout="stack" look={look} />
            <SlateOddsCell league={league} game={game} market="total" side="under" layout="stack" look={look} />
          </div>
        ) : (
          <div>
            <p className="text-caption text-fg-muted tabular-nums">
              {formatTipTime(game.startsAt)}
              {game.network ? ` · ${game.network}` : ""}
            </p>
            <div className="mt-1 flex flex-col gap-1">
              <MapTeamLine team={game.away.team} record={formatRecord(game.away.record)} />
              <MapTeamLine team={game.home.team} record={formatRecord(game.home.record)} />
            </div>
          </div>
        )}
        {age}
        <div className="mt-1.5 flex items-center gap-2">
          <MapTripLine game={game} />
          <span className="ml-auto shrink-0">
            <ResearchMatchupLink href={matchupHref} compact />
          </span>
        </div>
      </article>
    );
  }
  return (
    <article aria-label="Chosen game" className={cn("mx-auto max-w-xl rounded-xl bg-card/90 p-4 shadow-2xl backdrop-blur-md", className)}>
      <div className="relative z-0 flex items-center gap-3">
        <MatchupWash away={game.away.team.color} home={game.home.team.color} />
        <span className="flex shrink-0 flex-col items-center gap-1">
          <TeamLogo team={game.away.team} className="size-9" />
          <span className="text-caption text-fg-muted tabular-nums">{formatRecord(game.away.record)}</span>
        </span>
        <div className="min-w-0 flex-1 text-center">
          <p className="text-body font-semibold text-fg">
            {game.away.team.fullName} at {game.home.team.fullName}
          </p>
          <p className="mt-0.5 text-label text-fg-muted tabular-nums">
            {formatTipTime(game.startsAt)} · {game.network}
          </p>
        </div>
        <span className="flex shrink-0 flex-col items-center gap-1">
          <TeamLogo team={game.home.team} className="size-9" />
          <span className="text-caption text-fg-muted tabular-nums">{formatRecord(game.home.record)}</span>
        </span>
      </div>
      {prices ? <div className="mt-3">{prices}</div> : null}
      {age}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {travel ? (
          <p className="flex min-w-0 items-center gap-2 text-label text-fg-soft tabular-nums" aria-live="polite">
            <MiniFlight game={game} />
            <span className="min-w-0">{travel}</span>
          </p>
        ) : (
          <span />
        )}
        <ResearchMatchupLink href={matchupHref} />
      </div>
    </article>
  );
}

function OddsGrid({ league, game, look, compact }: { league: string; game: Game; look: SlateCellLook; compact: boolean }) {
  return (
    <div className={cn("grid grid-cols-3 [&_button]:h-full [&_button]:w-full [&_button]:max-w-none", compact ? "gap-1" : "gap-2")}>
      <OddsLabel>Spread</OddsLabel>
      <OddsLabel>Moneyline</OddsLabel>
      <OddsLabel>Total</OddsLabel>
      <SlateOddsCell league={league} game={game} market="spread" side="away" layout="stack" look={look} />
      <SlateOddsCell league={league} game={game} market="moneyline" side="away" layout="stack" look={look} />
      <SlateOddsCell league={league} game={game} market="total" side="over" layout="stack" look={look} />
      <SlateOddsCell league={league} game={game} market="spread" side="home" layout="stack" look={look} />
      <SlateOddsCell league={league} game={game} market="moneyline" side="home" layout="stack" look={look} />
      <SlateOddsCell league={league} game={game} market="total" side="under" layout="stack" look={look} />
    </div>
  );
}

function OddsLabel({ children }: { children: string }) {
  return <span className="text-center text-caption font-medium text-fg-subtle">{children}</span>;
}
