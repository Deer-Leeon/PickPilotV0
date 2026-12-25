"use client";

import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { SheetPicker } from "@/components/ui/SheetPicker";
import type { Team } from "@/data/types";
import { cn } from "@/lib/cn";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { CollegeRosterPlayer } from "@/lib/research/studio/collegePlayers";
import { sectionTitle } from "../shared/styles";

function RosterList({
  away,
  home,
  awayPlayers,
  homePlayers,
  selectedId,
  hrefFor,
  onSelect,
}: {
  away: Team;
  home: Team;
  awayPlayers: readonly CollegeRosterPlayer[];
  homePlayers: readonly CollegeRosterPlayer[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <ClubList team={away} players={awayPlayers} selectedId={selectedId} hrefFor={hrefFor} onSelect={onSelect} />
      <ClubList team={home} players={homePlayers} selectedId={selectedId} hrefFor={hrefFor} onSelect={onSelect} />
    </div>
  );
}

function ClubList({
  team,
  players,
  selectedId,
  hrefFor,
  onSelect,
}: {
  team: Team;
  players: readonly CollegeRosterPlayer[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
  onSelect?: (id: string) => void;
}) {
  return (
    <section>
      <h2 className={cn(sectionTitle, "px-3 pb-2")}>{team.abbr}</h2>
      {players.length === 0 ? (
        <p className="px-3 text-body text-fg-muted">No saved box.</p>
      ) : (
        <ul className="flex flex-col">
          {players.map((player) => {
            const selected = player.id === selectedId;
            return (
              <li key={player.id} {...flashKey(standOutTargets.player(player.id))}>
                <Link
                  href={hrefFor(player.id)}
                  onClick={onSelect ? () => onSelect(player.id) : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 hover:bg-raised active:bg-raised",
                    selected && "bg-selected text-selected-fg hover:bg-selected",
                  )}
                >
                  <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-8" />
                  <span className="min-w-0">
                    <span className="block text-body font-semibold break-words">{player.name}</span>
                    <span className={cn("block text-caption", selected ? "text-selected-fg" : "text-fg-muted")}>{player.position}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Both clubs from the saved box: a column from a 48rem page, a sheet below that. */
export function CollegePlayerRoster({
  away,
  home,
  awayPlayers,
  homePlayers,
  selectedId,
  hrefFor,
}: {
  away: Team;
  home: Team;
  awayPlayers: readonly CollegeRosterPlayer[];
  homePlayers: readonly CollegeRosterPlayer[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
}) {
  return (
    <aside className="hidden shrink-0 flex-col bg-card @3xl:flex @3xl:w-72 @3xl:overflow-y-auto">
      <div className="p-2">
        <RosterList away={away} home={home} awayPlayers={awayPlayers} homePlayers={homePlayers} selectedId={selectedId} hrefFor={hrefFor} />
      </div>
    </aside>
  );
}

/** Opens the same roster as a sheet while the column is hidden. */
export function CollegePlayerChange({
  current,
  away,
  home,
  awayPlayers,
  homePlayers,
  selectedId,
  hrefFor,
}: {
  current: CollegeRosterPlayer | null;
  away: Team;
  home: Team;
  awayPlayers: readonly CollegeRosterPlayer[];
  homePlayers: readonly CollegeRosterPlayer[];
  selectedId: string | null;
  hrefFor: (id: string) => string;
}) {
  return (
    <SheetPicker
      className="shrink-0 @3xl/page:hidden"
      title="Players"
      size="full"
      actionLabel={current ? "Change player" : "Choose a player"}
    >
      {(close) => (
        <div className="p-2">
          <RosterList
            away={away}
            home={home}
            awayPlayers={awayPlayers}
            homePlayers={homePlayers}
            selectedId={selectedId}
            hrefFor={hrefFor}
            onSelect={() => close()}
          />
        </div>
      )}
    </SheetPicker>
  );
}
