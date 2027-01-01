import type { NightGame } from "./checkRota";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";
import type { SavedGameLine } from "./fixtures/nba/realLines";

/** One game on one night: "2026-12-23|NYK|BOS". */
export function pricedGame(date: string, away: string, home: string): string {
  return `${date}|${away}|${home}`;
}

export function lineGame(line: Pick<SavedGameLine, "date" | "id">): string {
  const [away = "", home = ""] = line.id.toUpperCase().split("-");
  return pricedGame(line.date, away, home);
}

export function propGame(prop: Pick<SavedProp, "date" | "away" | "home">): string {
  return pricedGame(prop.date, prop.away, prop.home);
}

/** One provider's props for one game, so a merge replaces only that provider's. */
export function propFeedGame(prop: Pick<SavedProp, "date" | "away" | "home" | "feed">): string {
  return `${propGame(prop)}|${prop.feed ?? "bdl"}`;
}

/** The games that are under way, over, or past their tip time, as "2026-12-23|CHA|ORL". */
export function startedGames(rows: readonly NightGame[], now: number): Set<string> {
  return new Set(
    rows
      .filter((row) => row.status === "live" || row.status === "final" || (row.status === "scheduled" && Date.parse(row.startsAt) <= now))
      .map((row) => pricedGame(row.date, row.away, row.home)),
  );
}

/**
 * The saved prices with these new ones in place of the same games' old ones.
 * A `live` price is the last one before tip once its game has started, so
 * nothing replaces it then. A started game without one only takes an opening
 * price: what the current feed says by then is an in-play price.
 */
export function mergePrices<T extends { live?: true }>(saved: readonly T[], fresh: readonly T[], gameOf: (row: T) => string, started: ReadonlySet<string>): T[] {
  const live = (rows: readonly T[]) => new Set(rows.filter((row) => row.live).map(gameOf));
  const savedLive = live(saved);
  const freshLive = live(fresh);
  const taken = fresh.filter((row) => {
    const game = gameOf(row);
    return !started.has(game) || (!savedLive.has(game) && !freshLive.has(game));
  });
  const replaced = new Set(taken.map(gameOf));
  return [...saved.filter((row) => !replaced.has(gameOf(row))), ...taken];
}

/** `mergePrices` for props: each provider replaces only its own rows of a game. */
export function mergeProps(saved: readonly SavedProp[], fresh: readonly SavedProp[], started: ReadonlySet<string>): SavedProp[] {
  const both = new Set([...started].flatMap((game) => [`${game}|bdl`, `${game}|odds`]));
  return mergePrices(saved, fresh, propFeedGame, both);
}

/**
 * The time to record a price move at, or null when it is not one. After the
 * start only a `live` price still counts. It was seen before tip and is being
 * copied late, so it is dated no later than the tip.
 */
export function moveTime(live: boolean, game: { status: string | undefined; startsAt: string }, now: number): string | null {
  const tip = Date.parse(game.startsAt);
  const started = game.status === "live" || game.status === "final" || tip <= now;
  if (!started) return new Date(now).toISOString();
  return live ? new Date(Math.min(tip, now)).toISOString() : null;
}

export interface PricedSide {
  side: string;
  line: number;
  /** Null on a side that has no price. */
  price: number | null;
}

/** A saved line as the three markets the tables keep. A moneyline has no number, which the tables hold as 0. */
export function lineMarkets({ spread, moneyline, total }: SavedGameLine): { type: string; sides: PricedSide[] }[] {
  const side = (name: string, { line, price }: { line: number | null; price: number }): PricedSide => ({ side: name, line: line ?? 0, price });
  return [
    { type: "spread", sides: [side("away", spread.away), side("home", spread.home)] },
    { type: "moneyline", sides: [side("away", { ...moneyline.away, line: 0 }), side("home", { ...moneyline.home, line: 0 })] },
    { type: "total", sides: [side("over", total.over), side("under", total.under)] },
  ];
}

/** The sides a prop offers. */
export function propSides({ line, over, under }: SavedProp): PricedSide[] {
  return [{ side: "over", line, price: over || null }, ...(under === null ? [] : [{ side: "under", line, price: under || null }])];
}

/** The provider a prop came from, as the tables name it. */
export function propFeed(prop: Pick<SavedProp, "feed">): "bdl" | "odds" {
  return prop.feed ?? "bdl";
}
