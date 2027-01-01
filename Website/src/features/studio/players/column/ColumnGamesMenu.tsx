"use client";

import { formatGameCount } from "@/lib/format";
import { ClubPair } from "../search/ClubPair";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnMenu, type ColumnMenuSpec, type InPlace } from "./ColumnMenu";

const ALL = "";

export function gamesMenu({ games, shown, only, narrow, narrowHref, lead, search }: PlayersColumnModel): ColumnMenuSpec {
  const chosen = only ? shown : null;
  return {
    label: "Games on this night",
    prefix: "Games in the list",
    value: chosen?.game.id ?? ALL,
    lead,
    again: Boolean(search.results),
    menuClassName: "w-[26rem] max-h-[28rem]",
    options: [
      { value: ALL, label: "All games", detail: formatGameCount({ gameCount: games.length }), href: narrowHref(null) },
      ...games
        .filter((tile) => tile.hasPlayers)
        .map(({ game, title, detail }) => ({
          value: game.id,
          label: title,
          mark: <ClubPair away={game.away.team} home={game.home.team} />,
          detail,
          href: narrowHref(game.id),
        })),
    ],
    onSelect: (value) => narrow(value === ALL ? null : value),
    current: chosen?.label ?? "All games",
  };
}

/** Narrows the list to one game, or brings them all back. */
export function ColumnGamesMenu({ column, inPlace }: { column: PlayersColumnModel; inPlace?: InPlace }) {
  return <ColumnMenu name="games" spec={gamesMenu(column)} inPlace={inPlace} />;
}
