import type { BookId, Game, StatId } from "@/data/types";
import { formatTipTime } from "@/lib/format";
import { formatSpread } from "@/lib/research/odds";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { SlateMarket, SlateSide } from "@/lib/research/studio/slateCell";
import { routes, withStudioSeason } from "@/lib/routes";
import { DEFAULT_SEASON, type SeasonYear } from "@/lib/season";
import type { SlipLeg } from "./slipStore";

/**
 * Builders for slip legs. Every screen that can add to the slip goes through
 * these, so ids, wording and links stay the same wherever a pick comes from.
 */

const matchupLabel = (game: Game) => `${game.away.team.abbr} @ ${game.home.team.abbr}`;

interface PropLegInput {
  league: string;
  playerId: string;
  playerName: string;
  stat: StatId;
  line: number;
  side: "over" | "under";
  price: number;
  book: BookId | null;
  /** "vs NYK" or "@ BOS" */
  matchup: string;
  hits?: number | null;
  sample?: number | null;
  season?: SeasonYear;
}

export function propLeg(input: PropLegInput): SlipLeg {
  const side = input.side === "over" ? "Over" : "Under";
  return {
    id: `prop:${input.playerId}:${input.stat}:${input.side}:${input.line}`,
    title: `${input.playerName} ${side} ${input.line} ${STAT_FAMILIES[input.stat].shortLabel}`,
    subtitle: input.matchup,
    price: input.price,
    book: input.book,
    hits: input.hits ?? null,
    sample: input.sample ?? null,
    href: withStudioSeason(routes.studioPlayers(input.league, input.playerId, undefined, undefined, { stat: input.stat }), input.season ?? DEFAULT_SEASON),
  };
}

export type BoardMarket = SlateMarket;
export type BoardSide = SlateSide;

/** A leg for one cell on a game card. */
export function boardLeg(league: string, game: Game, market: BoardMarket, side: BoardSide, season: SeasonYear = DEFAULT_SEASON): SlipLeg | null {
  if (!game.markets) return null;
  const subtitle = `${matchupLabel(game)} · ${formatTipTime(game.startsAt)}`;
  const href = withStudioSeason(routes.studioMatchup(league, game.id), season);
  const base = { id: `${game.id}:${market}:${side}`, subtitle, hits: null, sample: null, href };

  if (market === "total" && (side === "over" || side === "under")) {
    const cell = game.markets.total[side];
    return { ...base, title: `${matchupLabel(game)} ${side === "over" ? "Over" : "Under"} ${cell.line}`, price: cell.price, book: cell.book };
  }
  if (side !== "away" && side !== "home") return null;
  const team = game[side].team;
  if (market === "spread") {
    const cell = game.markets.spread[side];
    return { ...base, title: `${team.nickname} ${formatSpread(cell.line ?? 0)} Spread`, price: cell.price, book: cell.book };
  }
  if (market === "moneyline") {
    const cell = game.markets.moneyline[side];
    return { ...base, title: `${team.nickname} Moneyline`, price: cell.price, book: cell.book };
  }
  return null;
}

/** The game behind a game-card leg ("nyk-bos:spread:away"). Prop and offer legs give null. */
export function boardGameId(legId: string): string | null {
  const match = /^([^:]+):(spread|moneyline|total):(away|home|over|under)$/.exec(legId);
  return match?.[1] ?? null;
}
