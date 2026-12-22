import type { Team } from "@/data/types";
import { formatWinPercent } from "@/lib/research/odds";
import { seasonOfDate } from "@/lib/season";
import type { MockupInjuries, MockupInjuryClub } from "./mockupInjuries";
import type { MockupLastFive, MockupLastFiveClub } from "./mockupLastFive";
import type { MockupOdds } from "./mockupOdds";
import type { MockupSplits } from "./mockupSplits";
import type { MockupStandings, MockupStandingClub } from "./mockupStandings";
import { winPredictor, type MockupWin } from "./mockupWin";
import { previewClub, previewText, type PreviewClub } from "./preview";
import type { MockupRest, MockupRestClub } from "./teamRest";

export interface MockupPreviewInput {
  rest?: MockupRest;
  win?: MockupWin;
  lastFive?: MockupLastFive;
  standings?: MockupStandings;
  odds?: MockupOdds;
  injuries?: MockupInjuries;
  /** College Venue splits, which carries the game's neutral-site flag. */
  splits?: MockupSplits;
  /** College clubs, named by school, so the wording drops "the" and takes a singular verb. */
  schools?: boolean;
}

/** One club on the AI preview. A missing figure stays null. */
export type MockupPreviewClub = PreviewClub;

/** Both clubs' win chance with the vig taken out, as Win predictor shows it. */
export interface MockupPreviewNoVig {
  awayPercent: string;
  homePercent: string;
  awayShare: number;
  homeShare: number;
}

/** Finished figures for the AI preview card. Null when the club has no saved matchup. */
export interface MockupPreview {
  gameDate: string;
  matchup: string;
  side: "away" | "home" | null;
  away: MockupPreviewClub;
  home: MockupPreviewClub;
  headline: string;
  sentences: readonly string[];
  noVig: MockupPreviewNoVig | null;
  /** True only when Venue splits shows this game at a neutral site. */
  neutral: boolean;
}

function sameDate(date: string | null | undefined, gameDate: string): boolean {
  return date === gameDate;
}

/** The matchup date the other pregame widgets already use. */
function gameDateOf(input: MockupPreviewInput): string | null {
  return input.odds?.gameDate ?? input.standings?.gameDate ?? input.lastFive?.gameDate ?? input.rest?.gameDate ?? null;
}

function clubsOf(input: MockupPreviewInput, gameDate: string): { away: Team; home: Team } | null {
  const standings = sameDate(input.standings?.gameDate, gameDate) ? input.standings : undefined;
  const lastFive = sameDate(input.lastFive?.gameDate, gameDate) ? input.lastFive : undefined;
  const odds = sameDate(input.odds?.gameDate, gameDate) ? input.odds : undefined;
  const rest = sameDate(input.rest?.gameDate, gameDate) ? input.rest : undefined;
  const away = standings?.away?.team ?? lastFive?.away?.team ?? odds?.away?.team ?? null;
  const home = standings?.home?.team ?? lastFive?.home?.team ?? odds?.home?.team ?? null;
  if (away && home) return { away, home };
  if (rest?.opponent) return { away: rest.club.team, home: rest.opponent.team };
  return null;
}

function sideOf(input: MockupPreviewInput, gameDate: string): "away" | "home" | null {
  if (sameDate(input.standings?.gameDate, gameDate) && input.standings?.side) return input.standings.side;
  if (sameDate(input.lastFive?.gameDate, gameDate) && input.lastFive?.side) return input.lastFive.side;
  if (sameDate(input.odds?.gameDate, gameDate) && input.odds?.side) return input.odds.side;
  return null;
}

function standingOf(standings: MockupStandings | undefined, team: Team, gameDate: string): MockupStandingClub | null {
  if (!standings || !sameDate(standings.gameDate, gameDate)) return null;
  if (standings.away?.team.id === team.id) return standings.away;
  if (standings.home?.team.id === team.id) return standings.home;
  return null;
}

function lastFiveOf(lastFive: MockupLastFive | undefined, team: Team, gameDate: string): MockupLastFiveClub | null {
  if (!lastFive || !sameDate(lastFive.gameDate, gameDate)) return null;
  if (lastFive.away?.team.id === team.id) return lastFive.away;
  if (lastFive.home?.team.id === team.id) return lastFive.home;
  return null;
}

function restOf(rest: MockupRest | undefined, team: Team, gameDate: string): MockupRestClub | null {
  if (!rest || !sameDate(rest.gameDate, gameDate)) return null;
  if (rest.club.team.id === team.id) return rest.club;
  if (rest.opponent?.team.id === team.id) return rest.opponent;
  return null;
}

/** The club's saved report, only when Injuries draws it for the same game. */
function injuriesOf(injuries: MockupInjuries | undefined, team: Team, gameDate: string): MockupInjuryClub | null {
  if (!injuries?.saved || !sameDate(injuries.gameDate, gameDate)) return null;
  if (injuries.away?.team.id === team.id) return injuries.away;
  if (injuries.home?.team.id === team.id) return injuries.home;
  return null;
}

function galleryClub(team: Team, input: MockupPreviewInput, gameDate: string): MockupPreviewClub {
  const injuries = injuriesOf(input.injuries, team, gameDate);
  return previewClub(team, {
    standing: standingOf(input.standings, team, gameDate),
    lastFive: lastFiveOf(input.lastFive, team, gameDate),
    rest: restOf(input.rest, team, gameDate),
    injuries: injuries ? { entries: injuries.entries, season: seasonOfDate(gameDate) } : null,
    school: input.schools === true,
  });
}

function noVigOf(win: MockupWin | undefined, gameDate: string): (MockupPreviewNoVig & { away: number; home: number }) | null {
  if (!win || !sameDate(win.gameDate, gameDate)) return null;
  const reading = winPredictor(win);
  if (!reading) return null;
  return {
    away: reading.away.percent,
    home: reading.home.percent,
    awayPercent: formatWinPercent(reading.away.percent),
    homePercent: formatWinPercent(reading.home.percent),
    awayShare: reading.away.share,
    homeShare: reading.home.share,
  };
}

/**
 * The AI preview for one player, quoting only figures the group's widgets already show.
 * Null when the club has no saved matchup.
 */
export function mockupPreview(input: MockupPreviewInput): MockupPreview | null {
  const gameDate = gameDateOf(input);
  if (!gameDate) return null;
  const clubs = clubsOf(input, gameDate);
  if (!clubs) return null;
  const away = galleryClub(clubs.away, input, gameDate);
  const home = galleryClub(clubs.home, input, gameDate);
  const noVig = noVigOf(input.win, gameDate);
  const neutral = sameDate(input.splits?.gameDate, gameDate) && input.splits?.neutral === true;
  const text = previewText({ away, home, win: noVig ? { away: noVig.away, home: noVig.home } : null, neutral });
  return {
    gameDate,
    matchup: `${clubs.away.abbr} @ ${clubs.home.abbr}`,
    side: sideOf(input, gameDate),
    away,
    home,
    headline: text.headline,
    sentences: text.sentences,
    neutral,
    noVig: noVig ? { awayPercent: noVig.awayPercent, homePercent: noVig.homePercent, awayShare: noVig.awayShare, homeShare: noVig.homeShare } : null,
  };
}
