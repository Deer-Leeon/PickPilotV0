"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { Game, GameRoster, GameRosters, RotationPlayer } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatTipTime } from "@/lib/format";
import { FeaturedOverPill, studioDisplay } from "./StudioParts";

export interface StudioBoard {
  game: Game;
  rosters: GameRosters;
}

/** Tonight's rotations, grouped by game, with the featured over on each row. */
export function StudioRosterBoard({
  league,
  boards,
  playerId,
  onSelect,
}: {
  league: string;
  boards: readonly StudioBoard[];
  playerId: string | null;
  onSelect: (playerId: string) => void;
}) {
  if (boards.length === 0) return <p className="py-8 text-center text-[12px] text-zinc-400">No games posted.</p>;
  return (
    <div className="space-y-4">
      {boards.map((board) => (
        <article key={board.game.id} className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720]">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
            <h3 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>
              {board.rosters.away.team.abbr} @ {board.rosters.home.team.abbr}
            </h3>
            <p className="text-[12px] text-zinc-400">
              {formatTipTime(board.game.startsAt)}
              {board.game.network ? ` · ${board.game.network}` : ""}
            </p>
          </header>
          <div className="grid grid-cols-1 lg:grid-cols-2">
            <Side league={league} roster={board.rosters.away} opponent={board.rosters.home.team.abbr} home={false} playerId={playerId} onSelect={onSelect} />
            <Side league={league} roster={board.rosters.home} opponent={board.rosters.away.team.abbr} home playerId={playerId} onSelect={onSelect} />
          </div>
        </article>
      ))}
    </div>
  );
}

function Side({
  league,
  roster,
  opponent,
  home,
  playerId,
  onSelect,
}: {
  league: string;
  roster: GameRoster;
  opponent: string;
  home: boolean;
  playerId: string | null;
  onSelect: (playerId: string) => void;
}) {
  return (
    <div className={cn("min-w-0", home && "lg:border-l lg:border-white/[0.06]")}>
      <div className="flex items-center gap-2 px-3 py-2">
        <span aria-hidden="true" className="h-4 w-[3px] rounded-full" style={{ background: roster.team.color }} />
        <span className="text-[13px] font-semibold text-white">{roster.team.abbr}</span>
        <span className="text-[10px] tracking-wide text-zinc-500 uppercase">{home ? "Home" : "Away"}</span>
      </div>
      <Group label="Starters" players={roster.starters} league={league} opponent={opponent} home={home} playerId={playerId} onSelect={onSelect} />
      <Group label="Bench" players={roster.bench} league={league} opponent={opponent} home={home} playerId={playerId} onSelect={onSelect} />
    </div>
  );
}

function Group({
  label,
  players,
  league,
  opponent,
  home,
  playerId,
  onSelect,
}: {
  label: string;
  players: readonly RotationPlayer[];
  league: string;
  opponent: string;
  home: boolean;
  playerId: string | null;
  onSelect: (playerId: string) => void;
}) {
  if (players.length === 0) return null;
  return (
    <div className="pb-2">
      <p className="px-3 pb-1 text-[10px] tracking-wider text-zinc-500 uppercase">{label}</p>
      <ul>
        {players.map((entry) => {
          const selected = entry.player.id === playerId;
          return (
            <li key={entry.player.id} className={cn("flex items-center gap-2 border-t border-white/[0.06] px-3 py-1.5", selected && "bg-white/[0.04]")}>
              <button type="button" onClick={() => onSelect(entry.player.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className="size-7!" />
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-semibold text-white">{entry.player.name}</span>
                  <span className="block text-[10px] text-zinc-500">{entry.player.position}</span>
                </span>
              </button>
              <FeaturedOverPill
                league={league}
                playerId={entry.player.id}
                playerName={entry.player.name}
                prop={entry.featuredProp}
                opponent={opponent}
                home={home}
                hits={entry.featuredHits}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
