import type { InjuryReportEntry, Team } from "@/data/types";
import { formatRecord } from "@/lib/format";
import { formatInjuryAverages, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { formatWinPercent } from "@/lib/research/odds";
import { formatWithout } from "@/lib/research/teammateWithout";
import type { MockupLastFiveClub } from "./mockupLastFive";
import { conferencePlace, type MockupStandingClub } from "./mockupStandings";
import { HEALTH_WEIGHT } from "./teamHealth";
import { formatRecentGames, formatRest, restClause, type MockupRestClub } from "./teamRest";

/** The listed player who weighs most on his club, in the words the Injuries section uses. */
export interface PreviewInjury {
  name: string;
  /** "out", "doubtful", "questionable" or "probable". */
  status: string;
  /** "31.2 min · 20.1 pts", with "· last season" when they come from there. */
  averages: string | null;
  /** "Davis 22.1 to 21.5 points, 6 games without". Null below the sample the section needs. */
  without: string | null;
}

/** One club on the preview. A missing figure stays null. */
export interface PreviewClub {
  team: Team;
  /** AP rank before tip. Omitted or null when the club is unranked or the gallery is NBA. */
  rank?: number | null;
  record: string | null;
  place: string | null;
  home: string | null;
  road: string | null;
  lastFiveWins: number | null;
  lastFivePlayed: number | null;
  /** Newest first, the same order Last five lists. */
  lastFiveResults: readonly ("win" | "loss")[];
  ats: string | null;
  /** Full days off before the game, as Health counts them. 0 is a back-to-back. */
  restDays: number | null;
  /** "2 days rest", as Health shows it. */
  rest: string | null;
  /** "2 games" in the eight days before the game. */
  recent: string | null;
  injury: PreviewInjury | null;
  /** A college club, named by its school: no article and a singular verb ("Gonzaga visits Michigan St"). */
  school: boolean;
}

/** What one club brings to the preview. A piece the page does not show is left out. */
export interface PreviewClubPieces {
  standing?: MockupStandingClub | null;
  lastFive?: MockupLastFiveClub | null;
  rest?: MockupRestClub | null;
  /** The report as the page shows it, with the season on screen so older averages say so. */
  injuries?: { entries: readonly InjuryReportEntry[]; season: number } | null;
  school?: boolean;
}

/** Both clubs' win chance in percent, as the Win predictor shows it. */
export interface PreviewWin {
  away: number;
  home: number;
}

export interface PreviewText {
  headline: string;
  sentences: readonly string[];
}

/** The listed player with the most weighed minutes. A player with no minute figure is not weighed. A tie goes by name. */
export function heaviestInjury(entries: readonly InjuryReportEntry[], season: number): PreviewInjury | null {
  let best: { entry: InjuryReportEntry; weight: number } | null = null;
  for (const entry of entries) {
    if (entry.minutes === null) continue;
    const weight = entry.minutes * HEALTH_WEIGHT[entry.status];
    if (!best || weight > best.weight || (weight === best.weight && entry.playerName.localeCompare(best.entry.playerName) < 0)) {
      best = { entry, weight };
    }
  }
  if (!best) return null;
  const { entry } = best;
  return {
    name: entry.playerName,
    status: INJURY_STATUS_LABELS[entry.status].toLowerCase(),
    averages: formatInjuryAverages(entry, season),
    without: entry.withoutHim ? formatWithout(entry.withoutHim) : null,
  };
}

export function previewClub(team: Team, pieces: PreviewClubPieces): PreviewClub {
  const { standing, lastFive, rest, injuries, school = false } = pieces;
  const games = lastFive?.games ?? [];
  const played = games.length > 0 ? games.length : null;
  const wins = played === null ? null : games.filter((game) => game.result === "win").length;
  return {
    team,
    rank: standing?.rank ?? lastFive?.rank ?? rest?.rank ?? null,
    record: standing?.record ? formatRecord(standing.record) : null,
    place: standing ? conferencePlace(standing.conferenceRank, standing.conference) : null,
    home: standing?.home ? formatRecord(standing.home) : null,
    road: standing?.road ? formatRecord(standing.road) : null,
    lastFiveWins: wins,
    lastFivePlayed: played,
    lastFiveResults: games.flatMap((game) => (game.result ? [game.result] : [])),
    ats: lastFive?.record ? `${lastFive.record.hits}–${lastFive.record.misses}` : null,
    restDays: rest?.restDays ?? null,
    rest: rest?.restDays != null ? formatRest(rest.restDays) : null,
    recent: rest?.recent != null ? formatRecentGames(rest.recent) : null,
    injury: injuries ? heaviestInjury(injuries.entries, injuries.season) : null,
    school,
  };
}

/** The nickname, with the AP rank in front when the poll ranked the club. */
function rankedName(club: PreviewClub): string {
  return club.rank != null ? `${club.rank} ${club.team.nickname}` : club.team.nickname;
}

/** One line: the favourite and his chance, or the records when no line was saved, or the names. At a neutral site neither club hosts. */
export function previewHeadline(away: PreviewClub, home: PreviewClub, win: PreviewWin | null, neutral = false): string {
  if (win) {
    const awayText = formatWinPercent(win.away);
    const homeText = formatWinPercent(win.home);
    if (awayText === homeText) return `${rankedName(away)} and ${rankedName(home)} even at ${awayText}`;
    const [favourite, other, percent] = win.away > win.home ? [away, home, awayText] : [home, away, homeText];
    return `${rankedName(favourite)} ${percent} to beat ${called(other)}`;
  }
  const named = (club: PreviewClub) => (club.record ? `${rankedName(club)} (${club.record})` : rankedName(club));
  return `${named(away)} ${neutral ? "vs." : "at"} ${named(home)}`;
}

/** "the Celtics", or "Gonzaga" for a school. A ranked club keeps its AP rank in front. */
function called(club: PreviewClub): string {
  const name = rankedName(club);
  return club.school ? name : `the ${name}`;
}

function capitalised(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function clubPhrase(club: PreviewClub): string {
  const bits = [club.record, club.place].filter((bit): bit is string => bit !== null);
  return bits.length === 0 ? called(club) : `${called(club)} (${bits.join(", ")})`;
}

function meetingSentence(away: PreviewClub, home: PreviewClub, neutral: boolean): string {
  if (neutral) return `${capitalised(clubPhrase(away))} and ${clubPhrase(home)} meet at a neutral site.`;
  return `${capitalised(clubPhrase(away))} ${away.school ? "visits" : "visit"} ${clubPhrase(home)}.`;
}

function lastFivePhrase(club: PreviewClub): string | null {
  if (club.lastFiveWins === null || club.lastFivePlayed === null) return null;
  const wins = `${called(club)} won ${club.lastFiveWins} of ${club.lastFivePlayed}`;
  return club.ats ? `${wins} and covered ${club.ats}` : wins;
}

function restPhrase(away: PreviewClub, home: PreviewClub): string | null {
  const clauses = [away, home].flatMap((club) => (club.restDays === null ? [] : [restClause(rankedName(club), club.restDays, club.school)]));
  const joined = clauses.join(", and ");
  return joined ? capitalised(joined) : null;
}

function joinNotes(notes: readonly string[]): string | null {
  if (notes.length === 0) return null;
  if (notes.length === 1) return notes[0] ?? null;
  return `${notes.slice(0, -1).join(", ")}, and ${notes[notes.length - 1]}`;
}

/** "Trae Young is out for the Wizards (31.2 min · 20.1 pts); Davis 22.1 to 21.5 points, 6 games without." */
export function injurySentence(club: PreviewClub): string | null {
  const injury = club.injury;
  if (!injury) return null;
  const averages = injury.averages ? ` (${injury.averages})` : "";
  const without = injury.without ? `; ${injury.without}` : "";
  return `${injury.name} is ${injury.status} for ${called(club)}${averages}${without}.`;
}

/** The headline, then who visits whom (or that they meet at a neutral site), their form, and each club's heaviest absence. */
export function previewText({ away, home, win, neutral = false }: { away: PreviewClub; home: PreviewClub; win: PreviewWin | null; neutral?: boolean }): PreviewText {
  const sentences = [meetingSentence(away, home, neutral)];
  const form = joinNotes([lastFivePhrase(away), lastFivePhrase(home)].filter((note): note is string => note !== null));
  const rest = restPhrase(away, home);
  if (form && rest) sentences.push(`In their last five, ${form}. ${rest}.`);
  else if (form) sentences.push(`In their last five, ${form}.`);
  else if (rest) sentences.push(`${rest}.`);
  for (const club of [away, home]) {
    const sentence = injurySentence(club);
    if (sentence) sentences.push(sentence);
  }
  return { headline: previewHeadline(away, home, win, neutral), sentences };
}

/** Matchup's preview: the figures its Odds card and Injuries section show, rest as Health counts it. */
export function matchupPreview(input: {
  away: Team;
  home: Team;
  standings: { away: MockupStandingClub | null; home: MockupStandingClub | null };
  lastFive: { away: MockupLastFiveClub | null; home: MockupLastFiveClub | null };
  rest: { away: MockupRestClub | null; home: MockupRestClub | null } | null;
  injuries: { away: readonly InjuryReportEntry[]; home: readonly InjuryReportEntry[]; season: number } | null;
  win: PreviewWin | null;
  /** College clubs, named by school. */
  school?: boolean;
  /** True only when the saved flag says this game is at a neutral site. */
  neutral?: boolean;
}): PreviewText {
  const { injuries, rest } = input;
  const school = input.school === true;
  const away = previewClub(input.away, {
    standing: input.standings.away,
    lastFive: input.lastFive.away,
    rest: rest?.away ?? null,
    injuries: injuries ? { entries: injuries.away, season: injuries.season } : null,
    school,
  });
  const home = previewClub(input.home, {
    standing: input.standings.home,
    lastFive: input.lastFive.home,
    rest: rest?.home ?? null,
    injuries: injuries ? { entries: injuries.home, season: injuries.season } : null,
    school,
  });
  return previewText({ away, home, win: input.win, neutral: input.neutral === true });
}

/** The overview as one short paragraph for Stand Outs. An absence keeps the name and the status. */
export function standOutParagraph(preview: PreviewText): string {
  const sentences = preview.sentences.map((sentence) => {
    const brief = sentence.match(/^(.+ is (?:out|doubtful|questionable|probable) for .+?)(?: \(|;|\.$)/);
    return brief ? `${brief[1]}.` : sentence;
  });
  return [`${preview.headline}.`, ...sentences].join(" ");
}
