"use client";

import { formatGameCount } from "@/lib/format";
import { ClubPair } from "../search/ClubPair";
import { BoardMenu } from "./BoardMenu";
import type { BoardModel } from "./useBoard";

const ALL = "all";

/** Any number of the night's games. */
export function BoardGamesMenu({ board }: { board: BoardModel }) {
  const { games, filters, gamesLabel } = board;
  const options = [
    { value: ALL, label: "All games", detail: formatGameCount({ gameCount: games.length }) },
    ...games.map(({ game, title, detail }) => ({ value: game.id, label: title, detail, mark: <ClubPair away={game.away.team} home={game.home.team} /> })),
  ];
  return (
    <BoardMenu
      name="games"
      label="Choose games"
      prefix="Games"
      current={gamesLabel}
      on={filters.games.length > 0}
      menuClassName="w-[26rem] max-h-none"
      multi={{
        label: "Games",
        groups: [{ options }],
        checked: filters.games.length > 0 ? filters.games : [ALL],
        onToggle: (value) => (value === ALL ? board.allGames() : board.toggleGame(value)),
      }}
    >
      {gamesLabel}
    </BoardMenu>
  );
}
