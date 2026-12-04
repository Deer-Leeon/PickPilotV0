import type { Game, GameLineOffer, InjuryReportEntry } from "@/data/types";
import { formatMatchup, formatPercent } from "@/lib/format";
import { availabilityStandOut, impactStandOut } from "./injuries";
import { hitRateTone, type StandOut } from "./standOut";
import { standOutTargets } from "./targets";
import { samplePhrase } from "./wording";

/**
 * Findings about games' lines and absences, shared by both designs' Games
 * boards, Studio's Matchup and Classic's Odds tab. On a board each one names
 * its game, since the board lists the whole night.
 */

export interface GameNaming {
  /** Put the game in the text, for a page that lists the whole night. */
  named: boolean;
  /** Where to research the game, or null when the page on screen shows it. */
  href: (gameId: string) => string | null;
}

/** What a win means for each kind of line, over the season the trend counts: "covered in 8 of 11 games this season". */
function outcome(offer: GameLineOffer, wins: number, games: number): string {
  const record = `${wins} of ${games} games ${samplePhrase("season")}`;
  if (offer.market === "moneyline") return `won ${record}`;
  if (isTotal(offer)) return offer.side === "under" ? `stayed under in ${record}` : `went over in ${record}`;
  return `covered in ${record}`;
}

function isTotal(offer: GameLineOffer): boolean {
  return offer.market === "total" || offer.market === "q1_total";
}

/** The other side of the same total, carrying the same record read the other way. */
function isMirror(offer: GameLineOffer, other: GameLineOffer): boolean {
  return (
    other.gameId === offer.gameId &&
    other.market === offer.market &&
    other.side !== offer.side &&
    other.trend.wins === offer.trend.losses &&
    other.trend.losses === offer.trend.wins
  );
}

/** A spread or moneyline belongs to a team, whose row is the fallback. A total belongs to the game. */
function teamTarget(offer: GameLineOffer, game: Game): string[] {
  if (offer.side === "away") return [standOutTargets.team(game.away.team.id)];
  if (offer.side === "home") return [standOutTargets.team(game.home.team.id)];
  return [];
}

/** The finding's text, led by its game when the page lists the whole night. */
export function withGame(text: string, game: Game, naming: GameNaming): string {
  return naming.named ? `${formatMatchup(game)} · ${text}` : text;
}

/**
 * Lines backed by a clear record, furthest from even first, judged like
 * every other hit rate. The Over and the Under of a total read one record
 * from both ends, so only the side the record favours is kept.
 */
export function lineRecordStandOuts(games: readonly { game: Game; offers: readonly GameLineOffer[] }[], naming: GameNaming): StandOut[] {
  const found: { item: StandOut; distance: number; games: number }[] = [];
  for (const { game, offers } of games) {
    for (const offer of offers) {
      const { wins, losses } = offer.trend;
      const sample = wins + losses;
      const tone = hitRateTone(wins, sample);
      if (!tone) continue;
      if (tone === "bad" && isTotal(offer) && offers.some((other) => isMirror(offer, other))) continue;
      const rate = wins / sample;
      found.push({
        distance: Math.abs(rate - 0.5),
        games: sample,
        item: {
          id: `${offer.id}:trend`,
          tone,
          subject: offer.title,
          figure: formatPercent(rate),
          text: withGame(outcome(offer, wins, sample), game, naming),
          href: naming.href(game.id),
          targets: [standOutTargets.offer(offer.id), ...teamTarget(offer, game)],
        },
      });
    }
  }
  return found
    .sort((a, b) => b.distance - a.distance || b.games - a.games || a.item.id.localeCompare(b.item.id))
    .map(({ item }) => item);
}

export interface Absence {
  game: Game;
  entry: InjuryReportEntry;
  teamAbbr: string;
}

/** Most certain first. */
const STATUS_ORDER: readonly InjuryReportEntry["status"][] = ["OUT", "DOUBTFUL", "PROBABLE", "QUESTIONABLE"];

/**
 * Two kinds, in this order: who is ruled out, doubtful or expected back, and
 * who gains from an absence. A sourced note on who gains puts its absence first.
 */
export function absenceStandOuts(absences: readonly Absence[], naming: GameNaming): [StandOut[], StandOut[]] {
  const sorted = [...absences].sort(
    (a, b) =>
      STATUS_ORDER.indexOf(a.entry.status) - STATUS_ORDER.indexOf(b.entry.status) ||
      Number(b.entry.impactNote !== null) - Number(a.entry.impactNote !== null),
  );
  const named = (item: StandOut | null, game: Game): StandOut[] => (item ? [{ ...item, text: withGame(item.text, game, naming) }] : []);
  return [
    sorted.flatMap(({ game, entry, teamAbbr }) => named(availabilityStandOut(entry, teamAbbr, naming.href(game.id)), game)),
    sorted.flatMap(({ game, entry }) => named(impactStandOut(entry, naming.href(game.id)), game)),
  ];
}
