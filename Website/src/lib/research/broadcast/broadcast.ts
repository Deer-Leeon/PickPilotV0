import type { Game } from "@/data/types";
import { formatRecord, formatTipTime } from "@/lib/format";
import { formatOdds, formatSpread, impliedProbability } from "@/lib/research/odds";

/**
 * The broadcast Games page: one matchup fills the screen, and the rest of the
 * slate is a strip. Every figure is computed from the same `Game` rows the
 * original board renders. A missing line is left out, never shown as zero.
 */

export interface BroadcastTeam {
  abbr: string;
  city: string;
  nickname: string;
  record: string;
  /** Null when the book has not posted a spread. */
  spreadLine: string | null;
  spreadPrice: string;
  /** Null when the book has not posted a price. */
  moneylinePrice: string | null;
  /** Implied win probability for the moneyline, percent. */
  winProbability: number;
}

export interface BroadcastGame {
  id: string;
  tipTime: string;
  network: string;
  venue: string;
  spreadSummary: string;
  totalSummary: string;
  away: BroadcastTeam;
  home: BroadcastTeam;
  /** Which side the spread favours. Empty when the line is missing or even. */
  favouriteAbbr: string;
  /** The one-line finding under the matchup. Null when there is nothing to call. */
  call: string | null;
}

export interface BroadcastStripRow {
  gameId: string;
  label: string;
  tipTime: string;
  /** Home spread. Null when the book has not posted one. */
  spreadLine: string | null;
  /** Home moneyline. Null when the book has not posted a price. */
  moneylinePrice: string | null;
  /** Total. Null when the book has not posted one. */
  totalLine: string | null;
}

const winProbability = (price: number) => Math.round(impliedProbability(price) * 100);

function teamView(game: Game, side: "away" | "home"): BroadcastTeam {
  const entry = game[side];
  const spread = game.markets.spread[side];
  const moneyline = game.markets.moneyline[side];
  return {
    abbr: entry.team.abbr,
    city: entry.team.city,
    nickname: entry.team.nickname,
    record: formatRecord(entry.record),
    spreadLine: spread.line === null ? null : formatSpread(spread.line),
    spreadPrice: formatOdds(spread.price),
    moneylinePrice: postedPrice(moneyline.price),
    winProbability: winProbability(moneyline.price),
  };
}

function spreadWidth(game: Game): number | null {
  const line = game.markets.spread.home.line;
  return line === null ? null : Math.abs(line);
}

/**
 * The default matchup: the scheduled game with the widest spread.
 * An earlier tip breaks a tie. A game with no spread does not win a tie
 * against one that has a line. When nothing is scheduled, the first game.
 */
export function pickHeroGame(games: readonly Game[]): Game | null {
  let hero: Game | null = null;
  for (const game of games) {
    if (game.status !== "scheduled") continue;
    if (!hero) {
      hero = game;
      continue;
    }
    const width = spreadWidth(game);
    const heroWidth = spreadWidth(hero);
    if (width === null && heroWidth === null) {
      if (game.startsAt < hero.startsAt) hero = game;
      continue;
    }
    if (width === null) continue;
    if (heroWidth === null || width > heroWidth || (width === heroWidth && game.startsAt < hero.startsAt)) {
      hero = game;
    }
  }
  return hero ?? games[0] ?? null;
}

/** The matchup in front: the requested game when it is on this slate, otherwise the hero. */
export function foregroundGame(games: readonly Game[], gameId: string | null): Game | null {
  if (gameId) {
    const selected = games.find((game) => game.id === gameId);
    if (selected) return selected;
  }
  return pickHeroGame(games);
}

/** The command center's game: the one in the URL, or the first game on the date. */
export function selectedBroadcastGame(games: readonly Game[], gameId: string | null): Game | null {
  if (gameId) {
    const selected = games.find((game) => game.id === gameId);
    if (selected) return selected;
  }
  return games[0] ?? null;
}

/**
 * The night that contains the requested game. An unknown id falls back to the
 * first game on the given date, which is today for the matchup screen.
 */
export function locateBroadcastGame(
  slates: Record<string, readonly Game[]>,
  gameId: string | null,
  fallbackDate: string,
): { date: string; games: readonly Game[]; game: Game } | null {
  if (gameId) {
    for (const [date, games] of Object.entries(slates)) {
      const game = games.find((entry) => entry.id === gameId);
      if (game) return { date, games, game };
    }
  }
  const games = slates[fallbackDate] ?? [];
  const game = games[0];
  return game ? { date: fallbackDate, games, game } : null;
}

function isExtreme(game: Game, slate: readonly Game[], kind: "widest" | "slimmest"): boolean {
  const width = spreadWidth(game);
  if (width === null) return false;
  for (const other of slate) {
    if (other.status !== "scheduled") continue;
    const otherWidth = spreadWidth(other);
    if (otherWidth === null) continue;
    if (kind === "widest" && otherWidth > width) return false;
    if (kind === "slimmest" && otherWidth < width) return false;
  }
  return true;
}

/** The one-line finding under the matchup, computed from the odds. */
export function broadcastCall(game: Game, slate: readonly Game[] = [game]): string | null {
  const { spread, moneyline } = game.markets;
  const line = spread.home.line;
  if (line === null) return null;

  const homePct = winProbability(moneyline.home.price);
  const awayPct = winProbability(moneyline.away.price);
  const favourite = line < 0 ? game.home.team : game.away.team;
  const totalLine = game.markets.total.over.line;
  const points = Math.abs(line);
  const totalNote = totalLine === null ? "" : `, total at ${totalLine}`;

  if (line === 0) {
    return totalLine === null ? "Pick'em: the books rate this a coin flip" : `Pick'em: the books rate this a coin flip, with the total at ${totalLine}`;
  }
  if (points >= 6) {
    const gap = isExtreme(game, slate, "widest") ? " — the widest gap on tonight's board" : "";
    return `${favourite.abbr} is a ${points}-point favourite${gap}`;
  }
  if (points <= 2) {
    const gap = isExtreme(game, slate, "slimmest") ? ": the slimmest separation on the board" : "";
    return `A ${points}-point spread${gap}${totalNote}`;
  }
  return `${favourite.abbr} by ${points} · the moneyline prices this ${Math.max(homePct, awayPct)}% to ${Math.min(homePct, awayPct)}%`;
}

export function toBroadcastGame(game: Game, slate: readonly Game[] = [game]): BroadcastGame {
  const away = teamView(game, "away");
  const home = teamView(game, "home");
  const line = game.markets.spread.home.line;
  const total = game.markets.total.over;
  return {
    id: game.id,
    tipTime: formatTipTime(game.startsAt),
    network: game.network,
    venue: game.venue.name,
    spreadSummary:
      line === null ? "" : line === 0 ? "Pick'em" : `${line < 0 ? home.city : away.city} ${formatSpread(-line)} favourite`,
    totalSummary: total.line === null ? "" : `Over/under ${total.line}`,
    away,
    home,
    favouriteAbbr: line === null || line === 0 ? "" : line < 0 ? home.abbr : away.abbr,
    call: broadcastCall(game, slate),
  };
}

/** A moneyline stores a price, not a line. Zero is not a posted price. */
function postedPrice(price: number): string | null {
  return price === 0 ? null : formatOdds(price);
}

export function toStripRows(games: readonly Game[]): BroadcastStripRow[] {
  return games.map((game) => {
    const line = game.markets.spread.home.line;
    const total = game.markets.total.over.line;
    return {
      gameId: game.id,
      label: `${game.away.team.abbr} @ ${game.home.team.abbr}`,
      tipTime: formatTipTime(game.startsAt),
      spreadLine: line === null ? null : formatSpread(line),
      moneylinePrice: postedPrice(game.markets.moneyline.home.price),
      totalLine: total === null ? null : String(total),
    };
  });
}
