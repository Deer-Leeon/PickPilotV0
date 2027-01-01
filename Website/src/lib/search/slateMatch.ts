import { EXACT, fitName, fitter, phraseIn, PREFIX, type Fitter, type NameFit, type NameKey } from "./match";
import type { Span } from "./normalize";
import type { IndexedClub, IndexedGame, IndexedPlayer } from "./slateIndex";

/** A player found through his club ranks under one found by his own name. */
const THROUGH_CLUB = 0.7;
/** Naming both clubs of a game is the clearest thing a query can say. */
const BOTH_SIDES = 10;
/** A one-letter word only reaches a player through his club beside a word of his name. */
const CLUB_ONLY_LENGTH = 2;

export interface Typed {
  tokens: readonly string[];
  fits: readonly Fitter[];
  /** Where the second side of "a vs b" starts. */
  split: number | null;
}

export function typed(tokens: readonly string[], split: number | null = null): Typed {
  return { tokens, fits: tokens.map(fitter), split };
}

/** How each typed word fits one name. */
export function fitsIn(key: NameKey, { tokens, fits }: Typed): (NameFit | null)[] {
  const phrase = phraseIn(key, tokens);
  return tokens.map((token, index) =>
    phrase && index >= phrase.start && index < phrase.start + phrase.length ? { score: EXACT, spans: [] } : fitName(key, token, fits[index]!),
  );
}

export type ClubFits = ReadonlyMap<IndexedClub, readonly (NameFit | null)[]>;

export function clubFits(clubs: readonly IndexedClub[], query: Typed): ClubFits {
  return new Map(clubs.map((club) => [club, fitsIn(club.key, query)]));
}

export interface Fit {
  score: number;
  spans: Span[];
  /** Whether some word fits only through a slip or the middle of a name. */
  loose?: boolean;
  /** Whether some word fits the player's own name. */
  named?: boolean;
}

const loose = (fit: NameFit) => fit.score < PREFIX - 5;

const mean = (total: number, query: Typed) => total / query.tokens.length;

/** Whether the words name this game's clubs. With two sides, each side must be its own club. */
export function fitGame(game: Pick<IndexedGame, "away" | "home">, query: Typed, clubs: ClubFits): Fit | null {
  const away = clubs.get(game.away)!;
  const home = clubs.get(game.home)!;
  const offset = game.away.team.nickname.length + 3;
  const spansFor = (side: "away" | "home", fit: NameFit): Span[] => {
    const club = game[side];
    const start = club.team.city.length + 1;
    const end = start + club.team.nickname.length;
    const move = (side === "home" ? offset : 0) - start;
    return fit.spans.flatMap(([from, to]): Span[] => (to > start && from < end ? [[Math.max(from, start) + move, Math.min(to, end) + move]] : []));
  };

  if (query.split !== null) {
    const split = query.split;
    const order = (first: "away" | "home", second: "away" | "home"): Fit | null => {
      let total = 0;
      let slipped = false;
      const spans: Span[] = [];
      for (let index = 0; index < query.tokens.length; index++) {
        const side = index < split ? first : second;
        const fit = (side === "away" ? away : home)[index];
        if (!fit) return null;
        total += fit.score;
        slipped ||= loose(fit);
        spans.push(...spansFor(side, fit));
      }
      return { score: mean(total, query) + BOTH_SIDES, spans, loose: slipped };
    };
    const a = order("away", "home");
    const b = order("home", "away");
    return a && b ? (b.score > a.score ? b : a) : a ?? b;
  }

  let total = 0;
  let onlyAway = false;
  let onlyHome = false;
  let slipped = false;
  const spans: Span[] = [];
  for (let index = 0; index < query.tokens.length; index++) {
    const a = away[index];
    const h = home[index];
    if (!a && !h) return null;
    if (!h) onlyAway = true;
    if (!a) onlyHome = true;
    const useHome = h && (!a || h.score > a.score);
    const fit = (useHome ? h : a)!;
    total += fit.score;
    slipped ||= loose(fit);
    spans.push(...spansFor(useHome ? "home" : "away", fit));
  }
  return { score: mean(total, query) + (onlyAway && onlyHome ? BOTH_SIDES : 0), spans, loose: slipped };
}

/**
 * Whether the words name this player, alone or with his club. With two
 * sides the first is the player and the second is the club he faces.
 */
export function fitPlayer(player: IndexedPlayer, query: Typed, clubs: ClubFits, opponent?: IndexedClub): Fit | null {
  const end = query.split ?? query.tokens.length;
  const other = opponent ? clubs.get(opponent)! : null;
  let total = 0;
  let slipped = false;
  if (query.split !== null) {
    if (!other) return null;
    for (let index = end; index < query.tokens.length; index++) {
      const fit = other[index];
      if (!fit) return null;
      total += fit.score;
      slipped ||= loose(fit);
    }
  }
  const own = fitsIn(player.key, query);
  const club = clubs.get(player.club)!;
  let named = false;
  const spans: Span[] = [];
  for (let index = 0; index < end; index++) {
    const mine = own[index];
    const theirs = club[index];
    const through = theirs ? theirs.score * THROUGH_CLUB : 0;
    if (!mine && !theirs) return null;
    if (mine && mine.score >= through) {
      named = true;
      total += mine.score;
      slipped ||= loose(mine);
      spans.push(...mine.spans);
    } else if (theirs) {
      total += through;
      slipped ||= loose(theirs);
    }
  }
  if (query.split !== null && !named) return null;
  if (!named && query.tokens.every((token) => token.length < CLUB_ONLY_LENGTH)) return null;
  return { score: mean(total, query), spans, loose: slipped, named };
}

/** Whether any word fits any name. */
export function knownWord(token: string, keys: Iterable<NameKey>): boolean {
  const fit = fitter(token);
  for (const key of keys) if (fitName(key, token, fit)) return true;
  return false;
}

export const EXACT_BAND = 5;
export const SLIP_BAND = 2;

/** Ties are broken inside one band of strength, so a longer prefix does not outrank a better-known player. */
export function band(score: number): number {
  if (score > EXACT) return 6;
  if (score >= EXACT - 3) return 5;
  if (score >= PREFIX - 5) return 4;
  if (score >= (PREFIX - 5) * THROUGH_CLUB) return 3;
  if (score >= 40) return 2;
  return 1;
}
