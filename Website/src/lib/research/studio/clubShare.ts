import type { ClubShare, ClubSharePlayer, ClubShareSample } from "@/data/types";

/** One of a club's played games, every player who logged minutes for it. */
export interface ClubShareGame {
  date: string;
  season: number;
  opponentAbbr: string;
  players: ClubSharePlayer[];
}

const LAST: Record<"l5" | "l10" | "l20", number> = { l5: 5, l10: 10, l20: 20 };

/** Empty share: every sample blank. */
export const EMPTY_CLUB_SHARE: ClubShare = {
  h2h: null,
  l5: null,
  l10: null,
  l20: null,
  season: null,
  prior: null,
};

/**
 * Sum each player who logged minutes in these club games.
 * Games arrive oldest first, so a later box supplies his name.
 * No games is null, never a zero line.
 */
export function clubShareTotals(games: readonly ClubShareGame[]): ClubShareSample | null {
  if (games.length === 0) return null;
  const byId = new Map<string, ClubSharePlayer>();
  for (const game of games) {
    for (const player of game.players) {
      const row = byId.get(player.id);
      if (!row) {
        byId.set(player.id, { ...player });
        continue;
      }
      row.pts += player.pts;
      row.reb += player.reb;
      row.ast += player.ast;
      if (player.fg3m !== null) row.fg3m = (row.fg3m ?? 0) + player.fg3m;
      row.name = player.name;
    }
  }
  return { games: games.length, players: [...byId.values()] };
}

/**
 * The samples Scoring share offers, counted from the club's games.
 * Last 5, last 10, last 20 and the season stay inside `current`.
 * Head to head is every game against tonight's opponent in either season.
 * `prior` is last season whole. A missed game is already absent from a
 * player's boxes, so it adds nothing to his total.
 */
export function clubShareBySample(
  current: readonly ClubShareGame[],
  prior: readonly ClubShareGame[],
  opponentAbbr: string,
): ClubShare {
  const both = [...prior, ...current];
  return {
    h2h: clubShareTotals(both.filter((game) => game.opponentAbbr === opponentAbbr)),
    l5: clubShareTotals(current.slice(-LAST.l5)),
    l10: clubShareTotals(current.slice(-LAST.l10)),
    l20: clubShareTotals(current.slice(-LAST.l20)),
    season: clubShareTotals(current),
    prior: clubShareTotals(prior),
  };
}
