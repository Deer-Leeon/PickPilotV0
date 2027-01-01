import type { StatId, Team } from "@/data/types";
import { formatWeekdayDate } from "@/lib/format";
import { sampleView, type BoardSample } from "@/lib/research/broadcast/boardSample";
import { rowForStat, topPerformers, type BoardRow } from "@/lib/research/broadcast/playerBoard";
import { isCoreStat } from "@/lib/research/stats";
import type { Span } from "./normalize";
import { parseQuery, type ParsedQuery, type QueryChip } from "./parseQuery";
import { searchTarget } from "./searchTarget";
import type { IndexedClub, IndexedGame, IndexedPlayer, SlateIndex } from "./slateIndex";
import { band, clubFits, EXACT_BAND, SLIP_BAND, fitGame, fitPlayer, knownWord, typed, type ClubFits, type Fit, type Typed } from "./slateMatch";
import { closestNames } from "./suggest";

interface HitBase {
  key: string;
  title: string;
  spans: readonly Span[];
  detail: string;
  /** The night and game the result opens on. */
  date: string;
  gameId: string;
  tonight: boolean;
}

export interface PlayerHit extends HitBase {
  kind: "player";
  id: string;
  headshotKey: string | null;
  /** His row on the stat searched for. Null on another night. */
  row: BoardRow | null;
  /** The stat the query asked for. */
  stat: StatId | null;
  /** The sample the query asked for. */
  sample: BoardSample | null;
}

export interface GameHit extends HitBase {
  kind: "game";
  away: Team;
  home: Team;
  /** The club the query named, for recent picks. */
  teamId: string;
}

export type SlateHit = PlayerHit | GameHit;

export interface SlateSection {
  heading: "Top result" | "Games" | "Players" | "Other nights";
  hits: SlateHit[];
}

export interface SlateResults {
  chips: QueryChip[];
  /** The sample the query asked for. */
  sample: BoardSample | null;
  sections: SlateSection[];
  /** Words left out because nothing matched them. */
  dropped: string[];
  /** The closest names when nothing matched. */
  suggestions: string[];
  /** Matches left out by the caps. */
  hidden: number;
}

export interface SlateContext {
  /** The night "today" counts from. */
  today: string;
  /** The stat the column shows. */
  stat: StatId;
  openGameId: string | null;
  /** Recent picks, newest first. */
  recent: readonly { kind: "player" | "team"; id: string }[];
  /** The stats on offer. A typed stat outside them is ignored. */
  offered?: readonly StatId[];
}

const GAMES = 4;
const PLAYERS = 8;
const ELSEWHERE = 6;
const GROUP = 12;

export interface Ranked {
  hit: SlateHit;
  score: number;
  loose?: boolean;
  /** Whether the query named this player himself. */
  named?: boolean;
  recent: number;
  minutes: number;
}

function playerHit(player: IndexedPlayer, game: IndexedGame, index: SlateIndex, stat: StatId, asked: StatId | null, spans: readonly Span[], sample: BoardSample | null = null): PlayerHit {
  const tonight = game.date === index.date && player.row?.gameId === game.id;
  const home = game.home === player.club;
  const side = game.away === player.club || home ? `${home ? "vs" : "@"} ${(home ? game.away : game.home).team.abbr}` : `${game.away.team.abbr} @ ${game.home.team.abbr}`;
  const parts = tonight ? [player.position, `${player.club.team.abbr} ${side}`] : [`${player.club.team.abbr} ${side}`, formatWeekdayDate(game.date)];
  return {
    kind: "player",
    key: `player:${player.id}`,
    id: player.id,
    title: player.name,
    spans,
    detail: parts.filter(Boolean).join(" · "),
    date: game.date,
    gameId: game.id,
    tonight,
    headshotKey: player.headshotKey,
    row: tonight && player.row ? sampled(player.row, asked ?? stat, sample) : null,
    stat: asked,
    sample,
  };
}

function sampled(row: BoardRow, stat: StatId, sample: BoardSample | null): BoardRow {
  const shown = rowForStat(row, stat);
  return sample && shown.stat ? { ...shown, ...sampleView(shown, row.log, shown.stat, sample, row.more) } : shown;
}

function gameHit(game: IndexedGame, index: SlateIndex, spans: readonly Span[], teamId = game.awayId): GameHit {
  return {
    kind: "game",
    key: `game:${game.date}:${game.id}`,
    title: game.title,
    spans,
    detail: game.detail,
    date: game.date,
    gameId: game.id,
    tonight: game.date === index.date,
    away: game.away.team,
    home: game.home.team,
    teamId,
  };
}

function recency(context: SlateContext, kind: "player" | "team", ...ids: string[]): number {
  const at = context.recent.findIndex((pick) => pick.kind === kind && ids.includes(pick.id));
  return at < 0 ? Infinity : at;
}

function order(context: SlateContext, playersFirst: boolean) {
  const open = (hit: SlateHit) => Number(hit.tonight && hit.gameId === context.openGameId);
  return (a: Ranked, b: Ranked) =>
    band(b.score) - band(a.score) ||
    Number(b.hit.tonight) - Number(a.hit.tonight) ||
    (Number(a.hit.kind === "player") - Number(b.hit.kind === "player")) * (playersFirst ? -1 : 1) ||
    open(b.hit) - open(a.hit) ||
    (a.recent === b.recent ? 0 : a.recent < b.recent ? -1 : 1) ||
    b.minutes - a.minutes ||
    b.score - a.score;
}

function sum(clubs: ClubFits, club: IndexedClub): number {
  return clubs.get(club)!.reduce((total, fit) => total + (fit?.score ?? 0), 0);
}

function findGames(index: SlateIndex, parsed: ParsedQuery, query: Typed | null, clubs: ClubFits | null, context: SlateContext): Ranked[] {
  const day = parsed.day ?? index.date;
  const found = new Map<string, Ranked[]>();
  for (const game of index.games) {
    const tonight = game.date === index.date;
    if (parsed.day && game.date !== parsed.day) continue;
    if (parsed.status && game.status !== parsed.status) continue;
    if (!query && !parsed.day && !tonight) continue;
    const fit: Fit | null = query && clubs ? fitGame(game, query, clubs) : { score: 0, spans: [] };
    if (!fit) continue;
    const lead = clubs && sum(clubs, game.home) > sum(clubs, game.away) ? game.homeId : game.awayId;
    const group = query && !parsed.day ? lead : `${game.date}|${game.id}`;
    const list = found.get(group) ?? [];
    list.push({ hit: gameHit(game, index, fit.spans, lead), score: fit.score, loose: fit.loose, recent: recency(context, "team", game.awayId, game.homeId), minutes: 0 });
    found.set(group, list);
  }
  // One game for each club named: tonight's, else the next, else the latest.
  return [...found.values()].flatMap((list) => {
    const best = Math.max(...list.map((entry) => band(entry.score)));
    const top = list.filter((entry) => band(entry.score) === best);
    const pick = searchTarget(top.map((entry) => ({ date: entry.hit.date, startsAt: "", entry })), day);
    return pick ? [pick.entry] : [];
  });
}

function findPlayers(index: SlateIndex, parsed: ParsedQuery, query: Typed | null, clubs: ClubFits | null, context: SlateContext): Ranked[] {
  const day = parsed.day ?? index.date;
  const ranked: Ranked[] = [];
  for (const player of index.players) {
    if (parsed.position && player.group !== parsed.position) continue;
    let games = player.games;
    if (parsed.status) games = games.filter((game) => game.status === parsed.status);
    // A group with no name stays on one night.
    if (parsed.hot || (!query && !parsed.day)) games = games.filter((game) => game.date === index.date && game.date === day);
    if (games.length === 0) continue;
    let fit: Fit | null = { score: 0, spans: [] };
    if (query && clubs) {
      if (query.split !== null) {
        const faced = new Map<IndexedGame, Fit>();
        const against = new Map<IndexedClub, Fit | null>();
        for (const game of games) {
          const opponent = game.away === player.club ? game.home : game.home === player.club ? game.away : null;
          if (!opponent) continue;
          if (!against.has(opponent)) against.set(opponent, fitPlayer(player, query, clubs, opponent));
          const found = against.get(opponent);
          if (found) faced.set(game, found);
        }
        games = [...faced.keys()];
        const target = searchTarget(games, day, parsed.day !== null);
        fit = target ? faced.get(target)! : null;
      } else fit = fitPlayer(player, query, clubs);
    }
    if (!fit) continue;
    const target = searchTarget(games, day, parsed.day !== null);
    if (!target) continue;
    const hit = playerHit(player, target, index, context.stat, parsed.stat, fit.spans, parsed.sample);
    if (!query && parsed.stat && !parsed.day && hit.row?.line == null) continue;
    ranked.push({ hit, score: fit.score, loose: fit.loose, named: fit.named, recent: recency(context, "player", player.id), minutes: player.minutes ?? (player.row?.line != null ? 1 : 0) });
  }
  // A stat nobody has a line for still lists the players.
  if (!query && parsed.stat && !parsed.day && ranked.length === 0 && !parsed.hot && context.offered?.includes(parsed.stat) && !isCoreStat(parsed.stat)) {
    return findPlayers(index, { ...parsed, stat: null }, query, clubs, { ...context, stat: parsed.stat }).map((entry) => ({ ...entry, hit: entry.hit.kind === "player" ? { ...entry.hit, stat: parsed.stat } : entry.hit }));
  }
  if (!parsed.hot) return ranked;
  const byId = new Map(ranked.map((entry) => [entry.hit.key, entry]));
  const rows = ranked.flatMap((entry) => (entry.hit.kind === "player" && entry.hit.row ? [entry.hit.row] : []));
  return topPerformers(rows, rows.length).map((row) => byId.get(`player:${row.id}`)!);
}

/** The board keeps every match, and works out stats and hit rates itself. */
type Reach = "column" | "board";

function find(index: SlateIndex, asked: ParsedQuery, query: Typed | null, context: SlateContext, reach: Reach = "column"): Ranked[] {
  const board = reach === "board";
  const parsed = board ? { ...asked, stat: null, sample: null, hot: false } : asked;
  const clubs = query ? clubFits(index.clubs, query) : null;
  const forPlayers = parsed.position !== null || parsed.hot || parsed.stat !== null || parsed.sample !== null;
  const games = forPlayers ? [] : findGames(index, parsed, query, clubs, context);
  const players = !query && !forPlayers && !board ? [] : findPlayers(index, parsed, query, clubs, context);
  if (parsed.hot) return players;
  // One letter says little about a club, so the best-known players lead.
  const ranked = [...games, ...players].sort(order(context, query?.tokens.join("").length === 1));
  // Beside a name typed in full, or several words that all fit, misspellings of other names are noise.
  const first = ranked[0];
  if (!first) return ranked;
  if (band(first.score) >= EXACT_BAND) return ranked.filter((entry) => band(entry.score) > SLIP_BAND && !entry.loose);
  return query && query.tokens.length > 1 && !first.loose ? ranked.filter((entry) => !entry.loose) : ranked;
}

function sectionsOf(ranked: readonly Ranked[], named: boolean, extra: number): SlateSection[] {
  const hits = ranked.map((entry) => entry.hit);
  const top = named ? hits.slice(0, 1) : [];
  const rest = hits.slice(top.length);
  const limit = (named ? PLAYERS : GROUP) + extra;
  const sections: SlateSection[] = [
    { heading: "Top result", hits: top },
    { heading: "Games", hits: rest.filter((hit) => hit.tonight && hit.kind === "game").slice(0, named ? GAMES + extra : Infinity) },
    { heading: "Players", hits: rest.filter((hit) => hit.tonight && hit.kind === "player").slice(0, limit) },
    { heading: "Other nights", hits: rest.filter((hit) => !hit.tonight).slice(0, named ? ELSEWHERE + extra : Infinity) },
  ];
  return sections.filter((section) => section.hits.length > 0);
}

export interface SlateMatches {
  parsed: ParsedQuery;
  /** Every match, best first. */
  ranked: Ranked[];
  named: boolean;
  dropped: string[];
  suggestions: string[];
}

/** Every player and game that matches a query, with the words nothing matched left out. */
export function matchSlate(index: SlateIndex, text: string, context: SlateContext, reach: Reach = "column"): SlateMatches {
  const read = parseQuery(text, { today: context.today, lastNight: index.lastNight, isName: index.isName, startsName: index.startsName });
  const parsed = reach === "column" && read.stat && context.offered && !context.offered.includes(read.stat) ? { ...read, stat: null, chips: read.chips.filter((chip) => chip.kind !== "stat") } : read;
  const query = parsed.sides ? typed([...parsed.sides[0], ...parsed.sides[1]], parsed.sides[0].length) : typed(parsed.names);
  const look = (words: Typed | null) => find(index, parsed, words, context, reach);
  const suggest = () => {
    if (parsed.names.length === 0) return [];
    // A name that is known without its filters was not misspelled.
    const bare = { ...parsed, stat: null, position: null, day: null, status: null, hot: false, sample: null };
    if (parsed.chips.length > 0 && find(index, bare, query, context, reach).length > 0) return [];
    return closestNames(parsed.names.join(" "), index);
  };
  const result = (ranked: Ranked[], named: boolean, dropped: string[] = []): SlateMatches => ({
    parsed,
    ranked,
    named,
    dropped,
    suggestions: ranked.length === 0 ? suggest() : [],
  });
  if (parsed.names.length === 0) return result(parsed.chips.length > 0 ? look(null) : [], false);

  const ranked = look(query);
  if (ranked.length > 0 || parsed.names.length < 2) return result(ranked, true);

  const keys = [...index.clubs, ...index.players].map((entry) => entry.key);
  let kept = parsed.names.filter((word) => knownWord(word, keys));
  let again = kept.length > 0 && kept.length < parsed.names.length ? look(typed(kept)) : [];
  // Every word is known but no one holds them all: keep the longest word that finds something.
  if (again.length === 0) {
    for (const word of [...kept].sort((a, b) => b.length - a.length)) {
      again = look(typed([word]));
      if (again.length > 0) {
        kept = [word];
        break;
      }
    }
  }
  if (again.length === 0) return result([], true);
  return result(again, true, parsed.names.filter((word) => !kept.includes(word)));
}

/** Ranked players and games for what was typed in the Players search. */
export function searchSlate(index: SlateIndex, text: string, context: SlateContext, extra = 0): SlateResults {
  const { parsed, ranked, named, dropped, suggestions } = matchSlate(index, text, context);
  const sections = sectionsOf(ranked, named, extra);
  const hidden = ranked.length - sections.reduce((sum, section) => sum + section.hits.length, 0);
  return { chips: parsed.chips, sample: parsed.sample, sections, dropped, suggestions, hidden };
}

/** The recent picks that can still be opened, newest first. */
export function recentHits(index: SlateIndex, context: SlateContext): SlateHit[] {
  return context.recent.flatMap((pick): SlateHit[] => {
    if (pick.kind === "player") {
      const player = index.players.find((entry) => entry.id === pick.id);
      const target = player && searchTarget(player.games, index.date);
      return player && target ? [playerHit(player, target, index, context.stat, null, [])] : [];
    }
    const target = searchTarget(index.games.filter((game) => game.awayId === pick.id || game.homeId === pick.id), index.date);
    return target ? [gameHit(target, index, [], pick.id)] : [];
  });
}

/** What a pick leaves in the recent list. */
export function recentOf(hit: SlateHit): { kind: "player" | "team"; id: string } {
  return hit.kind === "player" ? { kind: "player", id: hit.id } : { kind: "team", id: hit.teamId };
}
