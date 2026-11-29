"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { Game, InjuryReportEntry, SlateDate } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatTipTime, formatWeekdayDate } from "@/lib/format";
import { routes } from "@/lib/routes";
import { broadcastCall } from "./broadcast";
import type { GameStandOutPick } from "./gameStandOut";
import { flightTravel } from "./flightTip";
import { broadcastMarketPills } from "./markets";

interface BroadcastHudProps {
  league: string;
  games: readonly Game[];
  game: Game;
  selectedDate: SlateDate | undefined;
  standOut?: GameStandOutPick | null;
  /** Every finding for this game. The matchup card steps through them. The map keeps the first. */
  standOuts?: readonly GameStandOutPick[];
  onSelectGame: (gameId: string) => void;
  /** Map opens the broadcast matchup. Matchup adds the way back and the classic screen. */
  variant?: "map" | "matchup";
  injuries?: readonly InjuryReportEntry[];
  className?: string;
}

/** The card along the bottom: the chosen game, its lines, and the way into Matchup. */
export function BroadcastHud({ league, games, game, selectedDate, standOut = null, standOuts, onSelectGame, variant = "map", injuries = [], className }: BroadcastHudProps) {
  const { legs, toggle } = useSlip();
  const pills = broadcastMarketPills(league, game);
  const travel = flightTravel(game);
  const call = broadcastCall(game, games);
  const tight = variant === "matchup";
  const picks = variant === "matchup" && standOuts ? standOuts : standOut ? [standOut] : [];
  const [cursor, setCursor] = useState<{ gameId: string; index: number } | null>(null);
  const index = picks.length === 0 ? 0 : ((cursor?.gameId === game.id ? cursor.index : 0) % picks.length + picks.length) % picks.length;
  const shown = picks[index] ?? null;
  const step = (delta: number) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.preventDefault();
    setCursor({ gameId: game.id, index: (index + delta + picks.length) % picks.length });
  };

  return (
    <div className={cn("z-10 min-w-0", variant === "map" ? "w-full px-3 pb-3 sm:absolute sm:inset-x-0 sm:bottom-3 sm:px-6" : "w-full max-w-3xl shrink-0", className)}>
      <div className={cn("mx-auto max-w-3xl rounded-xl border border-white/10 bg-card/90 shadow-2xl backdrop-blur-md", tight ? "p-2.5" : "p-3 sm:p-4")}>
        {variant === "map" ? null : (
          <div className={cn("no-scrollbar flex items-center gap-1.5 overflow-x-auto", tight ? "pb-2" : "pb-3")}>
            {games.map((entry) => {
              const active = entry.id === game.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectGame(entry.id)}
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] transition",
                    active ? "bg-warm/15 text-warm" : "text-warm-muted hover:bg-warm/5 hover:text-warm",
                  )}
                >
                  {entry.away.team.abbr} @ {entry.home.team.abbr}
                </button>
              );
            })}
          </div>
        )}

        <div className={cn("flex items-center", tight ? "gap-2" : "gap-3")}>
          <TeamLogo team={game.away.team} className={tight ? "size-8" : "size-10"} />
          <div className="min-w-0 flex-1 text-center">
            <p className={cn("truncate font-semibold text-warm", tight ? "text-sm" : "text-sm sm:text-base")}>
              {game.away.team.fullName} at {game.home.team.fullName}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] text-warm-muted">
              <span>{selectedDate?.isToday ? "Today" : selectedDate ? formatWeekdayDate(selectedDate.date) : ""}</span>
              <span>· {formatTipTime(game.startsAt)}</span>
              <span className="rounded-full bg-warm/10 px-2 py-0.5 text-warm">{game.network}</span>
              {travel ? (
                <span className="inline-flex items-center gap-2">
                  <span className="tracking-[0.14em] text-warm">{travel.miles}</span>
                  <span className="h-2.5 w-px bg-white/25" aria-hidden="true" />
                  <span className="text-[10px] tracking-[0.18em] text-warm-muted uppercase">{travel.shift}</span>
                </span>
              ) : null}
            </p>
          </div>
          <TeamLogo team={game.home.team} className={tight ? "size-8" : "size-10"} />
        </div>

        <div className={cn("grid grid-cols-3", tight ? "mt-2 gap-1.5" : "mt-3 gap-2")}>
          {pills.map((pill) => {
            const saved = legs.some((leg) => leg.id === pill.id);
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={saved}
                onClick={() => toggle(pill.leg)}
                className={cn(
                  "rounded-lg border px-2 text-center font-mono text-xs transition",
                  tight ? "py-1" : "py-2",
                  saved ? "border-amber-400/60 bg-amber-500/15" : "border-transparent bg-warm/10 hover:bg-warm/15",
                )}
              >
                <span className="block text-[10px] uppercase tracking-[0.14em] opacity-70">
                  {pill.name}
                  {saved ? " ✓" : ""}
                </span>
                <span>
                  {pill.parts.map((part, index) => (
                    <span key={`${pill.id}-${index}`} className={part.bright ? "font-semibold text-warm" : "text-warm-muted"}>
                      {part.text}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        {call && !tight ? <p className="mt-2 text-center text-xs text-warm-muted">{call}</p> : null}
        {variant === "matchup" && injuries.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-warm-muted">Key injuries</span>
            {injuries.map((entry) => (
              <span key={entry.id} className="rounded-full bg-bad/15 px-2 py-0.5 font-mono text-[10px] text-bad-fg">
                {entry.playerName} ({entry.teamId.toUpperCase()}) · {entry.status}
              </span>
            ))}
          </div>
        ) : null}

        <div className={cn("flex items-center justify-between gap-3", tight ? "mt-1.5" : "mt-3")}>
          {shown ? (
            <StandOutChip
              pick={shown}
              saved={shown.leg ? legs.some((leg) => leg.id === shown.leg?.id) : false}
              onToggle={() => shown.leg && toggle(shown.leg)}
              count={picks.length}
              index={index}
              onStep={step}
            />
          ) : (
            <span />
          )}
          <div className="flex shrink-0 items-center gap-3">
            <Link href={routes.players(league)} className="text-sm text-warm-muted transition hover:text-warm">
              Props
            </Link>
            {variant === "matchup" ? (
              <>
                <Link href={routes.broadcast(league, game.id)} className="text-xs text-warm-muted transition hover:text-warm">
                  ← Back to Map
                </Link>
                <Link href={routes.game(league, game.id)} className="rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-charcoal">
                  Classic View →
                </Link>
              </>
            ) : (
              <Link href={routes.broadcastMatchup(league, game.id)} className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-charcoal">
                Open Matchup →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StandOutChip({
  pick,
  saved,
  onToggle,
  count,
  index,
  onStep,
}: {
  pick: GameStandOutPick;
  saved: boolean;
  onToggle: () => void;
  count: number;
  index: number;
  onStep: (delta: number) => (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const text = (
    <>
      <span className="truncate">
        {pick.standOut.subject} {pick.standOut.text}
        {saved ? " ✓" : ""}
      </span>
      {pick.standOut.figure ? (
        <span className={cn("shrink-0 font-mono font-semibold", pick.standOut.tone === "good" ? "text-good-fg" : "text-bad-fg")}>
          {pick.standOut.figure}
        </span>
      ) : null}
    </>
  );
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1 rounded-lg border px-1.5 py-1 text-xs text-warm",
        saved ? "border-amber-400/60 bg-amber-500/15" : "border-transparent bg-warm/10",
        count === 1 && !saved && "transition hover:bg-warm/15",
      )}
    >
      {count > 1 ? (
        <button type="button" aria-label="Previous stand-out" onClick={onStep(-1)} className="px-1 text-warm-muted transition hover:text-warm">
          ‹
        </button>
      ) : null}
      {pick.leg ? (
        <button type="button" aria-pressed={saved} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          {text}
        </button>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-2">{text}</span>
      )}
      {count > 1 ? <span className="shrink-0 font-mono text-[10px] text-warm-muted">{index + 1}/{count}</span> : null}
      {count > 1 ? (
        <button type="button" aria-label="Next stand-out" onClick={onStep(1)} className="px-1 text-warm-muted transition hover:text-warm">
          ›
        </button>
      ) : null}
    </div>
  );
}
