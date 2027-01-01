"use client";

import { useId } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { RosterGroup } from "@/lib/research/broadcast/columnRoster";
import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { DataAge } from "../../shared/DataAge";
import { FoldedPlayersButton } from "../FoldedPlayersButton";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnPlayerRow } from "./ColumnPlayerRow";

/** The expanded game's players, one club after the other. */
export function ColumnRoster({ column, onSelect }: { column: PlayersColumnModel; onSelect: (playerId: string) => void }) {
  return (
    <div className="flex flex-col gap-3 pt-2 pb-2">
      <DataAge kind="props" games={column.priced} className="-mb-1 px-2" />
      {column.roster.map((group) => (
        <Group key={group.team.id} group={group} column={column} onSelect={onSelect} />
      ))}
    </div>
  );
}

function Group({ group, column, onSelect }: { group: RosterGroup; column: PlayersColumnModel; onSelect: (playerId: string) => void }) {
  const id = useId();
  const open = column.unfolded(group);
  const rows = (list: readonly BoardRow[]) =>
    list.map((row) => (
      <ColumnPlayerRow
        key={row.id}
        row={row}
        selected={row.id === column.selectedId}
        href={column.playerHref(row.id)}
        onSelect={() => onSelect(row.id)}
        onWarm={() => column.warm(row.id)}
      />
    ));
  return (
    <section aria-label={group.team.fullName}>
      <h3 className="flex items-center gap-2 px-2 pb-1 text-label font-semibold text-fg-muted">
        <TeamLogo team={group.team} className="size-7!" />
        {group.team.fullName}
      </h3>
      <ul role="list" className="flex flex-col gap-0.5">
        {rows(group.shown)}
      </ul>
      {group.folded.length > 0 ? (
        <>
          <ul id={id} role="list" hidden={!open} className={open ? "mt-0.5 flex flex-col gap-0.5" : undefined}>
            {open ? rows(group.folded) : null}
          </ul>
          <FoldedPlayersButton
            open={open}
            folded={group.folded}
            controls={id}
            onToggle={() => column.fold(group)}
            className="mt-0.5 min-h-8 w-full px-2! text-left hover:bg-raised active:bg-raised max-sm:min-h-11"
          />
        </>
      ) : null}
    </section>
  );
}
