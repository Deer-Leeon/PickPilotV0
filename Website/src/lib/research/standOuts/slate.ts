import type { Game, GameLines, GameRosters } from "@/data/types";
import type { ResearchLinks } from "@/lib/routes";
import { absenceStandOuts, lineRecordStandOuts } from "./gameLines";
import { pickStandOuts, type StandOut } from "./standOut";

export interface SlateBoardGame {
  game: Game;
  /** Null when the game has no lines posted. */
  lines: GameLines | null;
  rosters: GameRosters;
}

/**
 * The Games board for the night on screen. Only what the board shows: each
 * game's spread, moneyline and total backed by a clear record, and the
 * players ruled out, with who gains from it. Each finding names its game and
 * points at its price or its injury chip.
 */
export function slateStandOuts(games: readonly SlateBoardGame[], links: ResearchLinks): StandOut[] {
  const records = lineRecordStandOuts(
    games.flatMap(({ game, lines }) => (lines ? [{ game, offers: [...lines.spread, ...lines.moneyline, ...lines.total] }] : [])),
    {
      named: true,
      href: (gameId) => links.game(gameId, "odds", games.find((entry) => entry.game.id === gameId)?.game.status),
    },
  );
  // The board marks only the players ruled out.
  const outs = games.flatMap(({ game, rosters }) =>
    [rosters.away, rosters.home].flatMap((roster) =>
      roster.injuries.filter((entry) => entry.status === "OUT").map((entry) => ({ game, entry, teamAbbr: roster.team.abbr })),
    ),
  );
  const [out, gains] = absenceStandOuts(outs, {
    named: true,
    href: (gameId) => links.game(gameId, "injuries", games.find((entry) => entry.game.id === gameId)?.game.status),
  });
  return pickStandOuts([records, out, gains]);
}
