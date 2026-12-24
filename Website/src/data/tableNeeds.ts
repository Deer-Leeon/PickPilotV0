import { lineGame, pricedGame, propGame } from "./closingPrices";
import type { SavedNba } from "./savedNba";

export interface TableNeeds {
  /** Every night a changed row falls on. */
  nights: string[];
  /** The vendor's player and game ids those rows name, as the id table stores them. */
  vendorIds: string[];
  /** Games with a changed price, as `pricedGame` writes them. */
  pricedGames: Set<string>;
  /** Those games and the ones that just ended. Each gets its closing prices if it is over. */
  closingGames: Set<string>;
}

/** What has to be looked up in the tables before these rows can be written. */
export function tableNeeds(changed: SavedNba): TableNeeds {
  const { schedule, gameIds, logs, lineups, lines, bdlLines, props, advanced, zones, injuries } = changed;
  const nights = new Set([schedule, gameIds, logs, lineups, lines, bdlLines, props, advanced, zones].flatMap((rows) => rows.map((row) => row.date)));
  const players = [
    ...[logs, props, advanced, zones, injuries.entries].flatMap((rows) => rows.map((row) => row.playerId)),
    ...lineups.flatMap((lineup) => [...lineup.awayPlayers, ...lineup.homePlayers].map((player) => player.playerId)),
  ];
  const pricedGames = new Set([...props.map(propGame), ...lines.map(lineGame), ...bdlLines.map(lineGame)]);
  const ended = schedule.filter((row) => row.status === "final").map((row) => pricedGame(row.date, row.away, row.home));
  return {
    nights: [...nights].sort(),
    vendorIds: [...new Set([...players, ...gameIds.map((game) => game.vendorId)].map(String))],
    pricedGames,
    closingGames: new Set([...pricedGames, ...ended]),
  };
}
