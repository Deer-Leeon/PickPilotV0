"use client";

import { formatGameCount } from "@/lib/format";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnGameTile } from "./ColumnGameTile";
import { ColumnRoster } from "./ColumnRoster";

/** The night's games, earliest tip first, with the expanded one's players under it. */
export function ColumnGameList({ column, surface, onSelect }: { column: PlayersColumnModel; surface: string; onSelect: (playerId: string) => void }) {
  return (
    <>
      {column.only ? null : (
        <p className="px-1 pb-2 text-caption font-medium text-fg-subtle">
          {formatGameCount({ gameCount: column.games.length })}
          {column.games.some((tile) => tile.game.status === "scheduled") ? " · Times ET" : ""}
        </p>
      )}
      <ul role="list" aria-label="Games" className="flex flex-col gap-2 pt-1">
        {column.listed.map((tile) => (
          <ColumnGameTile
            key={tile.game.id}
            tile={tile}
            open={tile.game.id === column.shown?.game.id}
            href={column.toggleHref(tile.game.id)}
            onToggle={() => column.toggle(tile.game.id)}
            surface={surface}
          >
            <ColumnRoster column={column} onSelect={onSelect} />
          </ColumnGameTile>
        ))}
      </ul>
    </>
  );
}
