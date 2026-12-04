import type { Game } from "@/data/types";
import { formatMatchup, formatPercent } from "@/lib/format";
import type { ResearchLinks } from "@/lib/routes";
import { impliedProbability } from "../odds";
import type { StandOut } from "./standOut";
import { standOutTargets } from "./targets";

/** At or above this win chance, as the moneyline prices it, the favourite leaves little value. */
export const LOPSIDED_PRICE = 0.75;

/** A spread this many points or fewer makes the game close to a coin flip. */
export const CLOSE_SPREAD = 2;

/**
 * What the board's prices say about a game, called out only when it is
 * clear: a lopsided favourite is a concern, a near coin flip a positive.
 * An ordinary game says nothing. A side without a posted price or line is
 * never read as zero; the game is left out instead.
 */
export function priceCallStandOuts(games: readonly Game[], links: ResearchLinks): StandOut[] {
  return games.flatMap((game) => {
    const call = lopsided(game, links) ?? close(game, links);
    return call ? [call] : [];
  });
}

function lopsided(game: Game, links: ResearchLinks): StandOut | null {
  const { away, home } = game.markets.moneyline;
  if (away.price === 0 || home.price === 0) return null;
  const side = impliedProbability(home.price) >= impliedProbability(away.price) ? "home" : "away";
  const chance = impliedProbability(game.markets.moneyline[side].price);
  if (chance < LOPSIDED_PRICE) return null;
  const team = game[side].team;
  return {
    id: `${game.id}:price-call`,
    tone: "bad",
    subject: `${team.abbr} moneyline`,
    figure: formatPercent(chance),
    text: `${formatMatchup(game)} · the win chance its price implies, little value left on the favourite`,
    href: links.game(game.id, "odds"),
    targets: [standOutTargets.offer(`${game.id}:moneyline:${side}`), standOutTargets.team(team.id)],
  };
}

function close(game: Game, links: ResearchLinks): StandOut | null {
  const { away, home } = game.markets.spread;
  if (home.line === null || home.price === 0 || away.price === 0) return null;
  const points = Math.abs(home.line);
  if (points > CLOSE_SPREAD) return null;
  const side = home.line <= 0 ? "home" : "away";
  return {
    id: `${game.id}:price-call`,
    tone: "good",
    subject: formatMatchup(game),
    figure: points === 0 ? "PK" : String(points),
    text: "point spread · the books see a close game",
    href: links.game(game.id, "odds"),
    targets: [standOutTargets.offer(`${game.id}:spread:${side}`), standOutTargets.team(game[side].team.id)],
  };
}
