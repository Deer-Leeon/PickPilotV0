import type { Game } from "@/data/types";
import { boardLeg } from "@/features/slip/legs";
import type { SlipLeg } from "@/features/slip/slipStore";
import { formatOdds, formatSpread, impliedProbability } from "@/lib/research/odds";

export interface PillPart {
  text: string;
  /** The side this pill saves, or Over on the total. */
  bright: boolean;
}

export interface MarketPill {
  id: string;
  name: "Spread" | "Moneyline" | "Total";
  label: string;
  parts: readonly PillPart[];
  leg: SlipLeg;
}

function favourite(awayPrice: number, homePrice: number): "away" | "home" {
  return impliedProbability(homePrice) >= impliedProbability(awayPrice) ? "home" : "away";
}

/**
 * The three lines on the command-center card. Spread and moneyline save the
 * favourite side. The total saves the over. A line that has not been posted
 * is left out.
 */
export function broadcastMarketPills(league: string, game: Game): MarketPill[] {
  const pills: MarketPill[] = [];
  const awaySpread = game.markets.spread.away.line;
  const homeSpread = game.markets.spread.home.line;
  if (awaySpread !== null && homeSpread !== null) {
    const side = homeSpread < 0 ? "home" : awaySpread < 0 ? "away" : favourite(game.markets.moneyline.away.price, game.markets.moneyline.home.price);
    const leg = boardLeg(league, game, "spread", side);
    if (leg) {
      pills.push({
        id: leg.id,
        name: "Spread",
        label: `${game.away.team.abbr} ${formatSpread(awaySpread)} / ${game.home.team.abbr} ${formatSpread(homeSpread)}`,
        parts: [
          { text: `${game.away.team.abbr} ${formatSpread(awaySpread)}`, bright: side === "away" },
          { text: " / ", bright: false },
          { text: `${game.home.team.abbr} ${formatSpread(homeSpread)}`, bright: side === "home" },
        ],
        leg,
      });
    }
  }

  const awayPrice = game.markets.moneyline.away.price;
  const homePrice = game.markets.moneyline.home.price;
  if (awayPrice !== 0 && homePrice !== 0) {
    const side = favourite(awayPrice, homePrice);
    const leg = boardLeg(league, game, "moneyline", side);
    if (leg) {
      pills.push({
        id: leg.id,
        name: "Moneyline",
        label: `${game.away.team.abbr} ${formatOdds(awayPrice)} / ${game.home.team.abbr} ${formatOdds(homePrice)}`,
        parts: [
          { text: `${game.away.team.abbr} ${formatOdds(awayPrice)}`, bright: side === "away" },
          { text: " / ", bright: false },
          { text: `${game.home.team.abbr} ${formatOdds(homePrice)}`, bright: side === "home" },
        ],
        leg,
      });
    }
  }

  const total = game.markets.total.over.line;
  if (total !== null) {
    const leg = boardLeg(league, game, "total", "over");
    if (leg) {
      pills.push({
        id: leg.id,
        name: "Total",
        label: `O/U ${total}`,
        parts: [
          { text: "O", bright: true },
          { text: "/U ", bright: false },
          { text: String(total), bright: true },
        ],
        leg,
      });
    }
  }
  return pills;
}
