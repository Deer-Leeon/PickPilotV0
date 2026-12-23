import type { PlayerFile, PlayerNightBoard } from "@/lib/research/broadcast/playerFile";
import { unpackBoardRows } from "@/lib/research/broadcast/boardRowPack";
import { loadNightBoard, loadPlayerFiles, researchFrom } from "./nightRequests";
import { mergeVisitedResearch, nightVersion, peekVisitedNight, rememberVisitedNight } from "./visitedNights";

/** How many players may load at once while the page is idle. A hover or a search does not wait for them. */
export const IDLE_CONCURRENCY = 2;

export interface PrefetchTarget {
  league: string;
  date: string;
  today: string;
  playerId: string;
}

interface PrefetchRuntime {
  board: (league: string, date: string, version: string) => Promise<PlayerNightBoard | null>;
  player: (league: string, date: string, version: string, playerId: string) => Promise<PlayerFile[] | null>;
}

const defaultRuntime: PrefetchRuntime = { board: loadNightBoard, player: loadPlayerFiles };

let runtime = defaultRuntime;
let idlePaused = false;
let idleRunning = 0;
const waiting: PrefetchTarget[] = [];
const inflight = new Map<string, Promise<void>>();

/** Load one player, and his night when the browser does not hold it yet. */
export function warmPlayer(target: PrefetchTarget): Promise<void> {
  const { league, date, today, playerId } = target;
  const version = nightVersion(date);
  if (version === null) return Promise.resolve();
  const found = peekVisitedNight(date);
  const held = found?.version === version ? found : null;
  if (held?.research[playerId]) return Promise.resolve();
  const key = `${date}:${version}:${playerId}`;
  const running = inflight.get(key);
  if (running) return running;
  const board = held ?? runtime.board(league, date, version).then((sent) => sent && { ...sent, rows: unpackBoardRows(sent.rows) });
  const work = Promise.all([board, runtime.player(league, date, version, playerId)])
    .then(([night, files]) => {
      if (!night) return;
      const research = researchFrom(files ?? [], night);
      if (peekVisitedNight(date)?.version === version) mergeVisitedResearch(date, version, research);
      else {
        const { games, matchups, rows } = night;
        rememberVisitedNight({ date, version, today, games, matchups, rows, research: Object.fromEntries(research.map((item) => [item.player.id, item])) });
      }
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, work);
  return work;
}

function pump() {
  while (!idlePaused && idleRunning < IDLE_CONCURRENCY) {
    const next = waiting.shift();
    if (!next) return;
    // Idle work stays on a night already held, so it only ever loads one player's file.
    if (!peekVisitedNight(next.date)) continue;
    idleRunning += 1;
    void warmPlayer(next).finally(() => {
      idleRunning -= 1;
      pump();
    });
  }
}

/** Players on the open night the reader is likely to open next, loaded one or two at a time. Replaces the last list. */
export function queueIdlePlayers(targets: readonly PrefetchTarget[]): void {
  waiting.length = 0;
  waiting.push(...targets);
  pump();
}

/** Hold idle work until the opened night is on screen. */
export function pauseIdlePrefetch(): void {
  idlePaused = true;
}

export function resumeIdlePrefetch(): void {
  idlePaused = false;
  pump();
}

/** The Players night a search href would open. Tonight is left out of the address. */
export function playersNightFromHref(href: string, today: string): { playerId: string; date: string } | null {
  const url = new URL(href, "http://pickpilot.local");
  if (!url.pathname.includes("/studio/players")) return null;
  const playerId = url.searchParams.get("player");
  if (!playerId) return null;
  return { playerId, date: url.searchParams.get("date") ?? today };
}

/** Warm the night a highlighted player search hit would open. */
export function prefetchSearchHit(href: string, base: { league: string; today: string }): void {
  const night = playersNightFromHref(href, base.today);
  if (night) void warmPlayer({ ...base, ...night });
}

/** Replace the loaders in tests, and forget every job. */
export function resetPrefetch(next: Partial<PrefetchRuntime> = {}): void {
  runtime = { ...defaultRuntime, ...next };
  waiting.length = 0;
  inflight.clear();
  idlePaused = false;
  idleRunning = 0;
}
