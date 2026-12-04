"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { Game, GameRoster, GameRosters, RotationPlayer } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatTipTime } from "@/lib/format";
import { FeaturedOverPill } from "../shared/FeaturedOverPill";
import { Term } from "@/components/ui/Term";
import { explain } from "@/lib/glossary";
import { card, fieldLabel, sectionTitle } from "../shared/styles";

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
  if (boards.length === 0) return <p className="rounded-xl bg-card py-10 text-center text-body text-fg-muted">No games posted.</p>;
  return (
    <div className="space-y-4">
      <p className={fieldLabel}>
        Tap a price to save it. The letter beside it is the pick&apos;s <Term {...explain("GRADE")} after=".">grade</Term>
      </p>
      {boards.map((board) => (
        <article key={board.game.id} className={cn(card, "@container")}>
          <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-2">
            <h3 className={sectionTitle}>
              {board.rosters.away.team.abbr} @ {board.rosters.home.team.abbr}
            </h3>
            <p className="text-label text-fg-muted">
              {formatTipTime(board.game.startsAt)}
              {board.game.network ? ` · ${board.game.network}` : ""}
            </p>
          </header>
          <div className="grid grid-cols-1 gap-2 px-2 pb-2 @3xl:grid-cols-2">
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
    <div className="min-w-0 rounded-lg bg-inset py-1">
      <div className="flex items-center gap-2 px-3 py-2">
        <span aria-hidden="true" className="h-4 w-1 rounded-full" style={{ background: roster.team.color }} />
        <span className="text-body font-semibold text-fg">{roster.team.nickname}</span>
        <span className="text-caption text-fg-subtle">{home ? "Home" : "Away"}</span>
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
      <p className={cn(fieldLabel, "px-3 pb-1")}>{label}</p>
      <ul className="space-y-0.5 px-1">
        {players.map((entry) => {
          const selected = entry.player.id === playerId;
          return (
            <li key={entry.player.id} className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-md px-2 py-2", selected ? "bg-accent-soft" : "hover:bg-tint")}>
              <button type="button" aria-pressed={selected} onClick={() => onSelect(entry.player.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                <PlayerAvatar name={entry.player.name} headshotKey={entry.player.headshotKey} className="size-8!" />
                <span className="min-w-0">
                  <span className={cn("block text-body font-semibold", selected ? "text-accent-fg" : "text-fg")}>{entry.player.name}</span>
                  <span className="block text-caption text-fg-subtle">{entry.player.position}</span>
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
                align="end"
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
