import { SHOW_PLAY_TYPES } from "../playTypeRanks";

/** A played game the filters can read. A log entry satisfies it. */
export interface LogGame {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
  restDays: number;
  min: number;
  pts?: number;
  reb?: number;
  ast?: number;
  fgm?: number;
  fga: number;
  fg3m?: number;
  fg3a?: number;
  fta?: number | null;
  pf?: number | null;
  usg: number | null;
  drives?: number | null;
  timeOfPoss?: number | null;
  postseason?: boolean;
  teamScore?: number | null;
  oppScore?: number | null;
  ranks?: string;
  /** The opponent's whole-season ranks by play type. */
  playRanks?: string;
  def?: string;
  rankWindows?: {
    l5: { dvp: number | null; ranks?: string; def?: string };
    l10: { dvp: number | null; ranks?: string; def?: string };
    l15: { dvp: number | null; ranks?: string; def?: string };
  };
  /** Site ids of teammates inside tenure who did not play. */
  teammatesOut: readonly string[];
  /** Site ids of teammates inside tenure who played. Absent on a file packed before F5. */
  teammatesWith?: readonly string[];
  /** Points allowed to his position group, ranked entering that game. Null until the league sample is big enough. */
  oppRanks: { dvp: number | null };
}

/** A night he missed. Home, away and the opponent are all it can answer. */
export interface MissedNight {
  id: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
}

export interface FilterChip {
  id: string;
  label: string;
  aliases: readonly string[];
  group: "suggested" | "splits" | "stats" | "ranks";
  /** A ranking or a counting stat. Turning it on opens a range. */
  range?: "rank" | "stat";
  /** The heading a ranking sits under. */
  section?: RankSection;
  /** True when a chip is on and no game in the chosen seasons can answer it. */
  noData?: true;
}

export type RankSection = "defense" | "play" | "zone";

interface RangeDef {
  id: string;
  label: string;
  aliases: readonly string[];
  group: FilterChip["group"];
  range: "rank" | "stat";
  section?: RankSection;
  /** Its name under its own heading, where "Def vs" is already said. */
  tab?: string;
  /** Its name on Suggested, where no heading says whose rank it is. */
  suggested?: string;
}

const PLACE = ["home", "away"] as const;
const SEASON_KIND = ["regular", "playoffs"] as const;
const MARGIN_KIND = ["blowout", "noblowout"] as const;
export const REST = ["b2b", "rest1", "rest2"] as const;

const ALL_RANGE_DEFS: readonly RangeDef[] = [
  { id: "dvp", label: "Def vs Position", aliases: ["position", "dvp", "rank", "ranking"], group: "ranks", range: "rank", section: "defense", tab: "Position" },
  { id: "defRtg", label: "DefRtg", aliases: ["defrtg", "defensive rating", "opp def"], group: "ranks", range: "rank", section: "defense", suggested: "Opp DefRtg" },
  { id: "pullUp", label: "Pull Up", aliases: ["pull up", "pullup", "pull up jumper", "off the dribble"], group: "ranks", range: "rank", section: "defense", suggested: "Def vs Pull Up" },
  { id: "pace", label: "Pace", aliases: ["pace", "opp pace", "tempo", "speed"], group: "ranks", range: "rank", section: "defense", suggested: "Opp Pace" },
  { id: "fg3aAllow", label: "3PT Att Allowed", aliases: ["3pt att", "3pt attempts allowed", "threes allowed"], group: "ranks", range: "rank", section: "defense" },
  { id: "ftaAllow", label: "FT Att Allowed", aliases: ["ft att", "ft attempts allowed", "free throws allowed"], group: "ranks", range: "rank", section: "defense" },
  { id: "pnrHandler", label: "PnR Ball Handler", aliases: ["pnr", "pick and roll", "pnr handler", "ball handler", "pick n roll"], group: "ranks", range: "rank", section: "play", suggested: "Def vs PnR Ball Handler" },
  { id: "iso", label: "Isolation", aliases: ["iso", "isolation", "one on one", "1 on 1"], group: "ranks", range: "rank", section: "play" },
  { id: "transition", label: "Transition", aliases: ["transition", "fast break", "fastbreak", "fast breaks"], group: "ranks", range: "rank", section: "play" },
  { id: "spotUp", label: "Spot Up", aliases: ["spot up", "spotup", "spot ups"], group: "ranks", range: "rank", section: "play" },
  { id: "handoff", label: "Handoff", aliases: ["handoff", "hand off", "dho", "dribble handoff"], group: "ranks", range: "rank", section: "play" },
  { id: "postUp", label: "Post Up", aliases: ["post up", "postup", "post ups", "low post"], group: "ranks", range: "rank", section: "play" },
  { id: "putback", label: "Putback", aliases: ["putback", "putbacks", "put back", "put backs"], group: "ranks", range: "rank", section: "play" },
  { id: "offScreen", label: "Off Screen", aliases: ["off screen", "offscreen", "off screens"], group: "ranks", range: "rank", section: "play" },
  { id: "atb3", label: "Above the Break", aliases: ["above the break", "atb", "3pt defense", "perimeter defense", "perimeter"], group: "ranks", range: "rank", section: "zone" },
  { id: "mid", label: "Mid Range", aliases: ["mid range", "midrange"], group: "ranks", range: "rank", section: "zone" },
  { id: "paint", label: "Paint non-RA", aliases: ["paint", "paint non ra", "floater"], group: "ranks", range: "rank", section: "zone" },
  { id: "ra", label: "Restricted Area", aliases: ["restricted area", "restricted", "rim", "at the rim", "rim protection"], group: "ranks", range: "rank", section: "zone", suggested: "Def vs Restricted Area" },
  { id: "min", label: "Minutes", aliases: ["min", "mins", "minutes"], group: "stats", range: "stat" },
  { id: "pts", label: "Points", aliases: ["pts", "points", "scoring"], group: "stats", range: "stat" },
  { id: "ast", label: "Assists", aliases: ["ast", "assists", "dimes"], group: "stats", range: "stat" },
  { id: "reb", label: "Rebounds", aliases: ["reb", "rebounds", "boards"], group: "stats", range: "stat" },
  { id: "usg", label: "USG%", aliases: ["usg", "usage", "usage rate"], group: "stats", range: "stat" },
  { id: "fg", label: "FG%", aliases: ["fg", "fg%", "field goal", "field goal percentage", "shooting percentage"], group: "stats", range: "stat" },
  { id: "fga", label: "FGA", aliases: ["fga", "shots", "shot attempts", "field goal attempts", "fg attempts"], group: "stats", range: "stat" },
  { id: "fg3a", label: "3PA", aliases: ["3pa", "three point attempts", "3pt attempts", "threes attempted"], group: "stats", range: "stat" },
  { id: "fg3m", label: "3P", aliases: ["3p", "threes", "3pm", "3s", "3pt made", "three pointers"], group: "stats", range: "stat" },
  { id: "fta", label: "FTA", aliases: ["fta", "free throws", "free throw attempts", "fts"], group: "stats", range: "stat" },
  { id: "pf", label: "Fouls", aliases: ["pf", "fouls", "personal fouls"], group: "stats", range: "stat" },
  { id: "drives", label: "Drives", aliases: ["drives", "drive"], group: "stats", range: "stat" },
  { id: "poss", label: "Time of Possession", aliases: ["possession", "time of possession", "touch time"], group: "stats", range: "stat" },
  { id: "margin", label: "Win/Loss Margin", aliases: ["margin", "win loss", "point differential"], group: "splits", range: "stat" },
  { id: "total", label: "Game Total Pts", aliases: ["total", "game total", "total points", "combined score"], group: "splits", range: "stat" },
];

/** Every range chip the site offers. */
export const RANGE_DEFS = ALL_RANGE_DEFS.filter((def) => SHOW_PLAY_TYPES || def.section !== "play");

export const SPLIT_DEFS: readonly { id: string; label: string; aliases: readonly string[]; family: readonly string[]; test: (game: LogGame) => boolean }[] = [
  { id: "home", label: "Home", aliases: ["home", "at home"], family: PLACE, test: (game) => game.isHome },
  { id: "away", label: "Away", aliases: ["away", "road", "on the road"], family: PLACE, test: (game) => !game.isHome },
  { id: "regular", label: "Regular Season", aliases: ["regular", "regular season", "reg season"], family: SEASON_KIND, test: (game) => game.postseason === false },
  { id: "playoffs", label: "Playoffs", aliases: ["playoffs", "playoff", "postseason", "post season"], family: SEASON_KIND, test: (game) => game.postseason === true },
  { id: "b2b", label: "B2B", aliases: ["b2b", "back", "back-to-back", "back to back", "back to backs", "b2bs", "second night", "no rest"], family: ["b2b"], test: (game) => game.restDays === 0 },
  { id: "blowout", label: "Blowout", aliases: ["blowout", "blowouts"], family: MARGIN_KIND, test: (game) => {
    const margin = gameMargin(game);
    return margin !== null && Math.abs(margin) >= 20;
  } },
  { id: "noblowout", label: "No Blowout", aliases: ["no blowout", "no blowouts", "non blowout", "without blowouts", "close", "close game", "close games"], family: MARGIN_KIND, test: (game) => {
    const margin = gameMargin(game);
    return margin !== null && Math.abs(margin) < 20;
  } },
];

export const RANGE_BY_ID = new Map(RANGE_DEFS.map((def) => [def.id, def]));
export const SPLIT_BY_ID = new Map(SPLIT_DEFS.map((def) => [def.id, def]));

export const SUGGESTED_IDS = ["min", "dvp", "h2h", "pnrHandler", "pace", "defRtg", "usg", "fga", "pullUp", "ra"] as const;

export function opponentOf(id: string): string | null {
  const match = /^opp:([A-Za-z]{2,3})$/.exec(id);
  return match ? match[1]!.toUpperCase() : null;
}

export function gameMargin(game: Pick<LogGame, "teamScore" | "oppScore">): number | null {
  if (game.teamScore === null || game.teamScore === undefined || game.oppScore === null || game.oppScore === undefined) return null;
  return game.teamScore - game.oppScore;
}

export const RANK_SCALE = { lo: 1, hi: 30 } as const;
export const CHALLENGING_RANGE = { lo: 1, hi: 10 } as const;
export const FAVORABLE_RANGE = { lo: 21, hi: 30 } as const;

/** Step the slider and the typed fields use for this chip. */
export function rangeStep(id: string): number {
  return id === "poss" ? 0.1 : 1;
}

/** True when this chip is a whole-season ranking, which L5, L10 and L15 do not change. */
export function isSeasonRank(id: string): boolean {
  return RANGE_BY_ID.get(id)?.section === "play";
}

/** The words on a ranking under its heading in Opp Rankings. */
export function tabLabel(chip: Pick<FilterChip, "id" | "label">): string {
  return RANGE_BY_ID.get(chip.id)?.tab ?? chip.label;
}

/** True when this chip is an opponent ranking. */
export function isRankChip(id: string): boolean {
  return RANGE_BY_ID.get(id)?.range === "rank";
}
