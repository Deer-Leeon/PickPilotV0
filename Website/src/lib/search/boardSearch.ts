import { writeBoardFilters, type BoardFilters, type BoardOffer, type BoardPatch } from "@/lib/research/broadcast/boardFilters";
import { boardList, isHotProp, playerProps, sortBoardProps, type BoardList, type BoardProp } from "@/lib/research/broadcast/boardProps";
import type { BoardSample } from "@/lib/research/broadcast/boardSample";
import type { BoardRow, BoardStat } from "@/lib/research/broadcast/playerBoard";
import type { Span } from "./normalize";
import type { QueryChip } from "./parseQuery";
import type { SlateIndex } from "./slateIndex";
import { band, EXACT_BAND } from "./slateMatch";
import { matchSlate, type GameHit, type Ranked, type SlateContext, type SlateHit } from "./slateSearch";

const STRIP_GAMES = 3;
const STRIP_ELSEWHERE = 3;
/** With nothing on this night the strip is the whole answer. */
const STRIP_ALONE = 12;
/** Past this many players found by name, the query reads as a group. */
const NAMED_LIMIT = 6;

export interface BoardResults {
  chips: QueryChip[];
  list: BoardList;
  /** The stats and sample in use: the typed ones, else the menus'. */
  stats: readonly BoardStat[];
  sample: BoardSample;
  /** Whether rows mix stats, so each has to name its own. */
  mixed: boolean;
  /** Matched letters by player id. */
  spans: ReadonlyMap<string, readonly Span[]>;
  /** Matching games on this night, then players and games on others. */
  strip: SlateHit[];
  dropped: string[];
  suggestions: string[];
}

type Found = { row: BoardRow; rank: number; named: boolean };

function foundPlayers(index: SlateIndex, ranked: readonly Ranked[], named: boolean): { found: Found[]; spans: Map<string, readonly Span[]> } {
  const rows = new Map(index.players.flatMap((player) => (player.row ? [[player.id, player.row] as const] : [])));
  const spans = new Map<string, readonly Span[]>();
  const found: Found[] = [];
  for (const entry of ranked) {
    const { hit } = entry;
    if (hit.kind !== "player" || !hit.tonight) continue;
    const row = rows.get(hit.id);
    if (!row) continue;
    spans.set(row.id, hit.spans);
    found.push({ row, rank: band(entry.score), named: Boolean(entry.named) });
  }
  if (!named) {
    // A group keeps lineup order.
    const order = new Map([...rows.keys()].map((id, at) => [id, at]));
    found.sort((a, b) => order.get(a.row.id)! - order.get(b.row.id)!);
  }
  // Naming both clubs of a game finds the game alone, so its players come from there.
  for (const entry of ranked) {
    const { hit } = entry;
    if (hit.kind !== "game" || !hit.tonight || band(entry.score) <= EXACT_BAND) continue;
    if (found.some(({ row }) => row.gameId === hit.gameId)) continue;
    for (const row of rows.values()) if (row.gameId === hit.gameId) found.push({ row, rank: band(entry.score), named: false });
  }
  return { found, spans };
}

function stripOf(ranked: readonly Ranked[], named: boolean, alone: boolean): SlateHit[] {
  const hits = ranked.map((entry) => entry.hit);
  const games = named ? hits.filter((hit): hit is GameHit => hit.tonight && hit.kind === "game").slice(0, STRIP_GAMES) : [];
  // A whole other night is its games. Beside rows on this night, only players named themselves are worth the room.
  const others = ranked.filter(({ hit, named: own }) => !hit.tonight && (hit.kind === "game" || (named && (alone || own)))).map((entry) => entry.hit);
  return [...games, ...others.slice(0, alone ? STRIP_ALONE : STRIP_ELSEWHERE)];
}

/** Every match on the night as board rows, and the games and other nights that also match. */
export function searchBoard(index: SlateIndex, text: string, context: SlateContext, filters: BoardFilters, offer: BoardOffer): BoardResults {
  const { parsed, ranked, named, dropped, suggestions } = matchSlate(index, text, context, "board");
  const asked = offer.stats.find((stat) => stat === parsed.stat) ?? null;
  const stats = asked ? [asked] : filters.stats;
  const sample = parsed.sample && offer.samples.includes(parsed.sample) ? parsed.sample : filters.sample;
  const { found, spans } = foundPlayers(index, ranked, named);
  const whole = !asked && !parsed.hot && found.filter((entry) => entry.named).length <= NAMED_LIMIT;

  let props: BoardProp[] = found.flatMap((entry) => playerProps(entry.row, whole && entry.named ? offer.stats : stats, sample, entry.rank));
  if (parsed.hot) props = sortBoardProps(props.filter(isHotProp), { key: "hitRate", direction: "desc" });
  const list = boardList(props, filters.sort, { searched: true });
  // The player searched for stays in view, line or no line.
  const lead = found[0];
  const kept = lead?.named ? list.folded.filter((row) => row.rank === lead.rank) : [];
  const shown = kept.length > 0 ? { ...list, shown: sortBoardProps([...list.shown, ...kept], filters.sort), folded: list.folded.filter((row) => !kept.includes(row)) } : list;

  return {
    chips: parsed.chips,
    list: shown,
    stats,
    sample,
    mixed: stats.length > 1 || props.some((row) => !stats.includes(row.on)),
    spans,
    strip: stripOf(ranked, named, shown.shown.length === 0),
    dropped,
    suggestions,
  };
}

/** Leaves the search for one game's board. A typed stat and sample move into the menus. */
export function boardGamePatch(filters: BoardFilters, gameId: string, results: Pick<BoardResults, "stats" | "sample"> | null, offer: BoardOffer): BoardPatch {
  const games = offer.games.length > 1 ? [gameId] : [];
  return { ...writeBoardFilters({ ...filters, games, stats: results?.stats ?? filters.stats, sample: results?.sample ?? filters.sample }), find: null };
}

/** A few queries that show what the search understands, built from this night. */
export function boardExamples(index: SlateIndex, offer: BoardOffer): string[] {
  const lined = index.players.filter((player) => player.row?.line != null);
  const lead = [...lined].sort((a, b) => (b.minutes ?? 0) - (a.minutes ?? 0))[0] ?? index.players.find((player) => player.row);
  const examples: string[] = [];
  if (offer.stats.includes("3PM")) examples.push(offer.samples.includes("season") ? "hot threes season" : "hot threes l5");
  else examples.push("hot l5");
  const game = index.games.find((entry) => entry.date === index.date);
  if (game) examples.push(`${game.away.team.nickname.toLowerCase()} guards`);
  if (lead) examples.push(`${lead.name.toLowerCase()} ${offer.stats.includes("AST") ? "assists" : "l5"}`);
  return examples;
}
