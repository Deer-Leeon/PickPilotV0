import type { Game, GameLineOffer, TeamStatKey, TeamWindowProfile, TrendRecord } from "@/data/types";
import { formatPercent } from "@/lib/format";

const SCHEME_STATS: { key: TeamStatKey; label: string }[] = [
  { key: "pts", label: "Points" },
  { key: "fgPct", label: "FG%" },
  { key: "fg3Pct", label: "Threes" },
  { key: "reb", label: "Rebounds" },
  { key: "ast", label: "Assists" },
  { key: "tov", label: "Turnovers" },
  { key: "pace", label: "Pace" },
];

export interface SchemeEdge {
  side: "away" | "home";
  text: string;
}

/** "NYK ATS: 8-3 (73%)". A trend with no games is left out. */
export function atsLabel(abbr: string, trend: TrendRecord): string | null {
  const record = recordLabel(trend);
  return record ? `${abbr} ATS: ${record}` : null;
}

/** "Game O/U: 7-5 Over (58%)". */
export function overLabel(trend: TrendRecord): string | null {
  const games = trend.wins + trend.losses;
  if (games <= 0) return null;
  return `Game O/U: ${trend.wins}-${trend.losses} Over (${formatPercent(trend.wins / games)})`;
}

/** "BOS 1H ATS: 9-3 (75%)". */
export function halfLabel(abbr: string, trend: TrendRecord): string | null {
  const record = recordLabel(trend);
  return record ? `${abbr} 1H ATS: ${record}` : null;
}

/** The four stored betting records, with any empty sample left out. */
export function bettingTrends(game: Game, spread: readonly GameLineOffer[], total: readonly GameLineOffer[], derivatives: readonly GameLineOffer[]): string[] {
  const away = spread.find((offer) => offer.side === "away");
  const home = spread.find((offer) => offer.side === "home");
  const over = total.find((offer) => offer.side === "over");
  const half = derivatives.find((offer) => offer.market === "h1_spread");
  const halfAbbr = half && (half.side === "away" || half.side === "home") ? game[half.side].team.abbr : null;
  return [
    away ? atsLabel(game.away.team.abbr, away.trend) : null,
    home ? atsLabel(game.home.team.abbr, home.trend) : null,
    over ? overLabel(over.trend) : null,
    half && halfAbbr ? halfLabel(halfAbbr, half.trend) : null,
  ].filter((pill): pill is string => pill !== null);
}

/** The three widest gaps between one side's offense rank and the other's defense rank. */
export function schemeEdges(away: TeamWindowProfile, home: TeamWindowProfile, awayAbbr: string, homeAbbr: string): SchemeEdge[] {
  const found: { gap: number; edge: SchemeEdge }[] = [];
  for (const stat of SCHEME_STATS) {
    pushEdge(found, "away", away.offense[stat.key].rank, home.defense[stat.key].rank, awayAbbr, homeAbbr, stat.label);
    pushEdge(found, "home", home.offense[stat.key].rank, away.defense[stat.key].rank, homeAbbr, awayAbbr, stat.label);
  }
  return found
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3)
    .map((entry) => entry.edge);
}

function pushEdge(
  found: { gap: number; edge: SchemeEdge }[],
  side: "away" | "home",
  offense: number,
  defense: number,
  offenseAbbr: string,
  defenseAbbr: string,
  label: string,
) {
  if (offense === defense) return;
  found.push({
    gap: Math.abs(offense - defense),
    edge: { side, text: `${offenseAbbr} #${offense} ${label} vs ${defenseAbbr} #${defense} ${label} Allowed` },
  });
}

function recordLabel(trend: TrendRecord): string | null {
  const games = trend.wins + trend.losses;
  if (games <= 0) return null;
  return `${trend.wins}-${trend.losses} (${formatPercent(trend.wins / games)})`;
}
