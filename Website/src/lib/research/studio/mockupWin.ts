import type { Game, Team } from "@/data/types";
import { noVig, winPercents } from "@/lib/research/odds";

/** One side of the saved moneyline the Win predictor reads. */
export interface MockupWinSide {
  team: Team;
  /** Posted American price. */
  price: number;
  /** AP rank before tip. Absent when the club is unranked. */
  rank?: number;
}

/**
 * The saved moneyline for one of the five players.
 * Both sides are null when no line was saved for his club.
 */
export interface MockupWin {
  playerId: string;
  away: MockupWinSide | null;
  home: MockupWinSide | null;
  /** Which side is his club. Null when there is no line. */
  side: "away" | "home" | null;
  gameDate: string | null;
}

/** One club on the Win predictor: its posted price and its chance with the vig taken out. */
export interface WinPredictorSide extends MockupWinSide {
  /** Percent to a tenth. The two sides add to 100.0. */
  percent: number;
  /** Share from 0 to 1, for the ring. */
  share: number;
}

export interface WinPredictor {
  away: WinPredictorSide;
  home: WinPredictorSide;
  /** The side the ring's centre speaks for: his club, or the favourite when there is no side. */
  focus: "away" | "home";
}

/** Both clubs' win chance from the saved moneyline. Null when either price is missing. */
export function winPredictor(line: MockupWin): WinPredictor | null {
  if (!line.away || !line.home) return null;
  const reading = noVig(line.away.price, line.home.price);
  if (!reading) return null;
  const percents = winPercents(reading);
  const favourite = percents.home > percents.away ? "home" : "away";
  return {
    away: { ...line.away, percent: percents.away, share: reading.awayShare },
    home: { ...line.home, percent: percents.home, share: reading.homeShare },
    focus: line.side ?? favourite,
  };
}

/** The game's own moneyline, read for no one's side, so the ring speaks for the favourite. A price of 0 is missing. */
export function gameWinPredictor(game: Game): WinPredictor | null {
  const moneyline = game.markets?.moneyline;
  const side = (team: Team, price: number | undefined, rank: number | undefined): MockupWinSide | null =>
    price === undefined || price === 0 ? null : { team, price, ...(rank != null ? { rank } : {}) };
  return winPredictor({
    playerId: "",
    away: side(game.away.team, moneyline?.away.price, game.away.rank),
    home: side(game.home.team, moneyline?.home.price, game.home.rank),
    side: null,
    gameDate: game.date,
  });
}
