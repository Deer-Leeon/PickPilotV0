import type { Game, GameLines, GameRosters, SlateGamePlayers } from "@/data/types";
import type { ResearchLinks } from "@/lib/routes";
import { absenceStandOuts, lineRecordStandOuts, withGame } from "./gameLines";
import { availabilityStandOut, impactStandOut, isStandOut, ruledOut } from "./injuries";
import { featuredPropStandOuts } from "./props";
import { priceCallStandOuts } from "./priceCalls";
import { pickStandOuts, type StandOut } from "./standOut";

export interface SlateBoardGame {
  game: Game;
  /** Null when the game has no lines posted. */
  lines: GameLines | null;
  rosters: GameRosters;
}

/**
 * The Games board, in both designs, for the night on screen. Only what the
 * board shows: each game's spread, moneyline and total backed by a clear
 * record, and the players ruled out, with who gains from it. Each finding
 * names its game and points at its price or its injury chip.
 */
export function slateStandOuts(games: readonly SlateBoardGame[], links: ResearchLinks): StandOut[] {
  const { records, out, gains } = slateFindings(games, links);
  return pickStandOuts([records, out, gains]);
}

/**
 * Broadcast's Games board: the same findings, plus what each game's prices
 * say (a lopsided favourite, a near coin flip) and each game's featured props,
 * worded as everywhere else (`featuredPropStandOuts`) and named by game. The
 * board lists teams, not players, so a prop finding falls back to its team's row.
 */
export function broadcastSlateStandOuts(games: readonly SlateBoardGame[], links: ResearchLinks): StandOut[] {
  const { records, out, gains } = slateFindings(games, links);
  const naming = { named: true, href: (gameId: string) => links.game(gameId, "odds") };
  const props = games.flatMap(({ game, rosters }) =>
    featuredPropStandOuts([rosters.away, rosters.home].flatMap((roster) => [...roster.starters, ...roster.bench]), links).map((item) => ({
      ...item,
      text: withGame(item.text, game, naming),
    })),
  );
  return pickStandOuts([records, priceCallStandOuts(games.map(({ game }) => game), links), out, gains, props]);
}

/** The Games board's kinds of finding, before they are picked: line records, players ruled out, and who gains. */
function slateFindings(games: readonly SlateBoardGame[], links: ResearchLinks) {
  const records = lineRecordStandOuts(
    games.flatMap(({ game, lines }) => (lines ? [{ game, offers: [...lines.spread, ...lines.moneyline, ...lines.total] }] : [])),
    { named: true, href: (gameId) => links.game(gameId, "odds") },
  );
  // The board marks only the players ruled out.
  const outs = games.flatMap(({ game, rosters }) =>
    [rosters.away, rosters.home].flatMap((roster) =>
      roster.injuries.filter((entry) => entry.status === "OUT").map((entry) => ({ game, entry, teamAbbr: roster.team.abbr })),
    ),
  );
  const [out, gains] = absenceStandOuts(outs, { named: true, href: (gameId) => links.game(gameId, "injuries") });
  return { records, out, gains };
}

/**
 * The players index: across the games given, the featured props that have
 * clearly been hitting or missing (or carry a grade at either end), the
 * players ruled out, and who gains from an absence.
 */
export function playerIndexStandOuts(slate: readonly SlateGamePlayers[], links: ResearchLinks): StandOut[] {
  const rosters = slate.flatMap(({ game, rosters: { away, home } }) => [
    { gameId: game.id, roster: away },
    { gameId: game.id, roster: home },
  ]);
  const players = rosters.flatMap(({ roster }) => [...roster.starters, ...roster.bench]);
  const absences = ruledOut(rosters, links);

  return pickStandOuts([
    featuredPropStandOuts(players, links),
    absences.map(({ entry, abbr, href }) => availabilityStandOut(entry, abbr, href)).filter(isStandOut),
    absences.map(({ entry, href }) => impactStandOut(entry, href)).filter(isStandOut),
  ]);
}
