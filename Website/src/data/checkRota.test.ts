import { describe, expect, it } from "vitest";
import { checkKey, dueChecks, espnScoreboardDates, fitChecks, liveOddsChecks, missingBoxNights, missingRatingNights, missingTrackingNights, nbaLiveNow, nextOddsNight, openGameIds, PUBLISH_EVERY_MS, PUBLISH_LIVE_MS, publishEveryMs, unfinishedNights, type CheckTry, nightStatsDue } from "./checkRota";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import { nextPropGame, propChecks, type PropCheck } from "./propRota";

const MINUTE = 60_000;
const tonight = "2026-12-23";
const nextNight = "2026-12-25";
const now = 10_000 * MINUTE;
const ago = (minutes: number, ok = true): CheckTry => ({ at: now - minutes * MINUTE, ok });
const due = (tries: [string, CheckTry][], limit = 5, night: string | null = tonight) =>
  dueChecks({ now, limit, tonight: night, nextNight, tries: new Map(tries) }).map(checkKey);

describe("dueChecks", () => {
  it("asks for tonight's odds, then injuries, then the next night", () => {
    expect(due([])).toEqual([`odds:${tonight}`, "injuries", `odds:${nextNight}`]);
    expect(due([], 5, null)).toEqual(["injuries", `odds:${nextNight}`]);
  });

  it("goes faster on a larger allowance", () => {
    const tries: [string, CheckTry][] = [[`odds:${tonight}`, ago(2)], ["injuries", ago(5)], [`odds:${nextNight}`, ago(5)]];
    expect(due(tries)).toEqual([]);
    expect(due(tries, 600)).toEqual([`odds:${tonight}`, "injuries"]);
  });

  it("tries a failed check again after a minute", () => {
    expect(due([[`odds:${tonight}`, ago(1, false)], ["injuries", ago(1)], [`odds:${nextNight}`, ago(1)]])).toEqual([`odds:${tonight}`]);
  });
});

describe("liveOddsChecks", () => {
  const liveDue = (tries: [string, CheckTry][], limit = 5, night: string | null = tonight) =>
    liveOddsChecks({ now, limit, tonight: night, nextNight, tries: new Map(tries) }).map(checkKey);

  it("asks for tonight's odds, then the next night, and leaves injuries out", () => {
    expect(liveDue([])).toEqual([`odds:${tonight}`, `odds:${nextNight}`]);
    expect(liveDue([])).not.toContain("injuries");
  });

  it("leaves tonight out when no game is still open", () => {
    expect(liveDue([], 5, null)).toEqual([`odds:${nextNight}`]);
  });

  it("asks tonight every minute on the paid allowance, and the next night every 30 minutes", () => {
    expect(liveDue([[`odds:${tonight}`, ago(1)], [`odds:${nextNight}`, ago(5)]], 600)).toEqual([`odds:${tonight}`]);
    expect(liveDue([[`odds:${tonight}`, ago(1)], [`odds:${nextNight}`, ago(30)]], 600)).toEqual([`odds:${tonight}`, `odds:${nextNight}`]);
  });
});

describe("fitChecks", () => {
  it("takes what the round has room for, and at least one", () => {
    const all = dueChecks({ now, limit: 5, tonight, nextNight, tries: new Map() });
    expect(fitChecks(all, 2)).toEqual({ take: all.slice(0, 1), left: 0 });
    expect(fitChecks(all, 0).take).toHaveLength(1);
    expect(fitChecks(all, 500)).toEqual({ take: all, left: 494 });
    expect(fitChecks([], 0)).toEqual({ take: [], left: 1 });
  });
});

describe("publishEveryMs", () => {
  it("publishes at once while an NBA game is live, and waits otherwise", () => {
    expect(publishEveryMs(true)).toBe(PUBLISH_LIVE_MS);
    expect(publishEveryMs(false)).toBe(PUBLISH_EVERY_MS);
  });
});

describe("openGameIds", () => {
  it("leaves out a game that is live, over, postponed or past its tip time", () => {
    const row = (away: string, minutes: number, status = "scheduled", date = tonight) => ({ date, away, home: "NYK", status, startsAt: new Date(now + minutes * MINUTE).toISOString() });
    const rows = [row("BOS", 5), row("CHI", -1), row("DET", 5, "live"), row("LAL", 5, "final"), row("MIA", 5, "postponed"), row("ORL", 5, "scheduled", nextNight)];
    expect([...openGameIds(rows, tonight, now)]).toEqual(["bos-nyk"]);
  });
});

describe("unfinishedNights", () => {
  const today = "2026-12-23";
  const row = (date: string, status: string) => ({ date, away: "BOS", home: "NYK", status, startsAt: `${date}T00:00:00Z` });

  it("finds past nights of the last week with a game not saved as over", () => {
    const rows = [row("2026-12-15", "live"), row("2026-12-16", "scheduled"), row("2026-12-20", "final"), row("2026-12-21", "live"), row("2026-12-21", "scheduled"), row("2026-12-22", "postponed"), row(today, "live")];
    expect(unfinishedNights(rows, today, now, new Map())).toEqual(["2026-12-16", "2026-12-21"]);
  });

  it("asks every round for a game still being played after midnight, and every ten minutes for the rest", () => {
    const rows = [row("2026-12-21", "live"), row("2026-12-22", "live")];
    const tried = (minutes: number) => new Map(rows.map((entry) => [entry.date, now - minutes * MINUTE]));
    expect(unfinishedNights(rows, today, now, tried(1))).toEqual(["2026-12-22"]);
    expect(unfinishedNights(rows, today, now, tried(10))).toEqual(["2026-12-21", "2026-12-22"]);
  });
});

describe("espnScoreboardDates", () => {
  const today = "2026-12-27";
  const row = (date: string, status: string) => ({ date, away: "DEN", home: "GSW", status, startsAt: `${date}T03:30:00Z` });

  it("asks ESPN for today and for stuck live nights in the last week", () => {
    const rows = [row("2026-12-19", "live"), row("2026-12-25", "live"), row("2026-12-26", "live"), row(today, "live")];
    const unfinished = unfinishedNights(rows, today, now, new Map());
    expect(unfinished).toEqual(["2026-12-25", "2026-12-26"]);
    expect(espnScoreboardDates(today, unfinished)).toEqual(["2026-12-27", "2026-12-25", "2026-12-26"]);
  });

  it("always includes today, even when no past night is unfinished", () => {
    expect(espnScoreboardDates(today, [])).toEqual([today]);
  });

  it("asks a stuck night again only when unfinishedNights says its turn has come", () => {
    const rows = [row("2026-12-25", "live"), row("2026-12-26", "live")];
    const tried = new Map([["2026-12-25", now - MINUTE], ["2026-12-26", now - MINUTE]]);
    const unfinished = unfinishedNights(rows, today, now, tried);
    expect(unfinished).toEqual(["2026-12-26"]);
    expect(espnScoreboardDates(today, unfinished)).toEqual(["2026-12-27", "2026-12-26"]);
  });

  it("leaves out a night older than 7 days, matching unfinishedNights", () => {
    const unfinished = unfinishedNights([row("2026-12-19", "live"), row("2026-12-20", "live")], today, now, new Map());
    expect(unfinished).toEqual(["2026-12-20"]);
    expect(espnScoreboardDates(today, unfinished)).toEqual(["2026-12-27", "2026-12-20"]);
    expect(espnScoreboardDates(today, unfinished)).not.toContain("2026-12-19");
  });
});

describe("nbaLiveNow", () => {
  const today = "2026-12-27";
  const lastNight = "2026-12-26";
  const row = (date: string, status: string, season?: number) => ({
    date,
    away: "DEN",
    home: "GSW",
    status,
    startsAt: `${date}T03:30:00Z`,
    ...(season === undefined ? {} : { season }),
  });

  it("does not count a Dec 25 live row as NBA live on Dec 27", () => {
    expect(nbaLiveNow([row("2026-12-25", "live")], today, lastNight)).toBe(false);
  });

  it("counts a live game today", () => {
    expect(nbaLiveNow([row(today, "live")], today, lastNight)).toBe(true);
  });

  it("counts a live game last night, because that game can still be on after midnight", () => {
    expect(nbaLiveNow([row(lastNight, "live")], today, lastNight)).toBe(true);
  });

  it("does not count a Dec 25 final", () => {
    expect(nbaLiveNow([row("2026-12-25", "final")], today, lastNight)).toBe(false);
  });

  it("does not count a 2025-26 live row", () => {
    expect(nbaLiveNow([row(today, "live", 2025)], today, lastNight)).toBe(false);
  });
});

describe("nextOddsNight", () => {
  const later = ["2026-12-29", "2026-12-30"];

  it("picks the unfilled later night before a filled one", () => {
    expect(nextOddsNight(later, ["2026-12-30"], 0)).toBe("2026-12-30");
  });

  it("cycles filled later nights so a later posted line can still arrive", () => {
    expect(nextOddsNight(later, [], 0)).toBe("2026-12-29");
    expect(nextOddsNight(later, [], 1)).toBe("2026-12-30");
  });

  it("returns null when there is no later night", () => {
    expect(nextOddsNight([], ["2026-12-29"], 0)).toBeNull();
  });
});

/** Runs the updater's rounds for four hours and returns the oldest each kind gets, in minutes. */
function night(limit: number, live: number) {
  const games: SavedGameId[] = Array.from({ length: 15 }, (_, index) => ({ vendorId: index + 1, date: tonight, away: "BOS", home: "NYK", season: 2026, state: index < live ? "in_progress" : "scheduled" }));
  const later: SavedGameId[] = Array.from({ length: 40 }, (_, index) => ({ vendorId: index + 100, date: nextNight, away: "BOS", home: "NYK", season: 2026, state: "scheduled" }));
  const props = new Map<number, PropCheck>();
  const tries = new Map<string, CheckTry>();
  const oldest = { odds: 0, injuries: 0, props: 0 };
  const opened = new Set(games.slice(0, live).map((game) => game.vendorId));
  let turn = 0;
  let clock = now;
  let window = now;
  let used = 0;
  const spend = (count: number) => {
    for (let index = 0; index < count; index += 1) {
      if (clock - window >= MINUTE) [window, used] = [clock, 0];
      if (used >= limit) [clock, window, used] = [window + MINUTE, window + MINUTE, 0];
      used += 1;
      clock += 300;
    }
  };
  const look = () => {
    if (clock < now + 30 * MINUTE) return;
    const age = (at: number | undefined) => (clock - (at ?? now)) / MINUTE;
    oldest.odds = Math.max(oldest.odds, age(tries.get(`odds:${tonight}`)?.at));
    oldest.injuries = Math.max(oldest.injuries, age(tries.get("injuries")?.at));
    for (const game of games.slice(live)) oldest.props = Math.max(oldest.props, age(props.get(game.vendorId)?.at));
  };
  const dueProps = () => {
    const seen = new Map(props);
    let nextTurn = turn;
    let count = 0;
    for (let guard = 0; guard < games.length + later.length; guard += 1) {
      const game = nextPropGame([...games, ...later], { today: tonight, now: clock, checks: seen, opened, turn: nextTurn });
      if (!game) break;
      seen.set(game.vendorId, { at: clock, empty: false });
      nextTurn += 1;
      count += 1;
    }
    return count;
  };
  while (clock < now + 240 * MINUTE) {
    const before = live > 0 ? 3 : 1;
    const checks = propChecks(limit, before, dueProps());
    spend(before);
    for (let index = 0; index < checks; index += 1) {
      const game = nextPropGame([...games, ...later], { today: tonight, now: clock, checks: props, opened, turn });
      if (!game) break;
      turn += 1;
      spend(1);
      look();
      props.set(game.vendorId, { at: clock, empty: false });
    }
    const { take, left } = fitChecks(dueChecks({ now: clock, limit, tonight, nextNight, tries }), limit - before - checks);
    for (const check of take) {
      spend(2);
      look();
      tries.set(checkKey(check), { at: clock, ok: true });
    }
    if (limit < 60) spend(Math.min(left, 3));
    clock += used >= limit ? Math.max(250, window + MINUTE - clock) : limit >= 60 ? 1_000 : 5_000;
  }
  return oldest;
}

describe("a night with 15 games", () => {
  it("keeps tonight fresh on the trial", () => {
    const oldest = night(5, 0);
    expect(oldest.odds).toBeLessThanOrEqual(6);
    expect(oldest.injuries).toBeLessThanOrEqual(11);
    expect(oldest.props).toBeLessThanOrEqual(12);
  });

  it("still checks the later games while early ones are live", () => {
    const oldest = night(5, 5);
    expect(oldest.odds).toBeLessThanOrEqual(7);
    expect(oldest.injuries).toBeLessThanOrEqual(12);
    expect(oldest.props).toBeLessThanOrEqual(15);
  });

  it("keeps everything within two minutes, and injuries within five, on the paid allowance", () => {
    for (const live of [0, 5]) {
      const oldest = night(600, live);
      expect(oldest.odds).toBeLessThanOrEqual(2);
      expect(oldest.props).toBeLessThanOrEqual(2);
      expect(oldest.injuries).toBeLessThanOrEqual(5);
    }
  });
});

describe("past nights that lack data", () => {
  const today = "2026-12-31";
  const final = (date: string, away: string, home: string, status = "final") => ({ date, startsAt: `${date}T23:00:00Z`, status, away, home });
  const gap = (tries: [string, number][] = []) => ({ today, now, tries: new Map(tries) });
  const played = (date: string, team: string, playerId = 1, min: number | null = 30) => ({ date, team, playerId, min });

  it("finds finals where either club has nobody who played, newest first", () => {
    const games = [final("2026-12-20", "BOS", "MIA"), final("2026-12-26", "CHA", "ATL"), final("2026-12-28", "CLE", "BOS"), final("2026-12-29", "LAC", "IND", "live"), final(today, "LAL", "NOP")];
    const box = [played("2026-12-20", "BOS"), played("2026-12-20", "MIA"), played("2026-12-26", "CHA"), played("2026-12-28", "CLE"), played("2026-12-28", "BOS", 2, 0)];
    expect(missingBoxNights(games, box, gap())).toEqual(["2026-12-28", "2026-12-26"]);
  });

  it("waits ten minutes for a recent night and six hours for an older one", () => {
    const games = [final("2026-11-07", "DEN", "IND"), final("2026-12-28", "CLE", "BOS")];
    expect(missingTrackingNights(games, [], gap([["2026-11-07", now - 20 * MINUTE], ["2026-12-28", now - 9 * MINUTE]]))).toEqual([]);
    expect(missingTrackingNights(games, [], gap([["2026-11-07", now - 361 * MINUTE], ["2026-12-28", now - 10 * MINUTE]]))).toEqual(["2026-12-28", "2026-11-07"]);
    expect(missingTrackingNights(games, [{ date: "2026-12-28", team: "CLE" }, { date: "2026-12-28", team: "BOS" }], gap())).toEqual(["2026-11-07"]);
  });

  it("finds a player who played with no defensive rating", () => {
    const box = [played("2026-12-20", "BOS"), played("2026-12-21", "BOS"), played("2026-12-22", "BOS", 1, 0)];
    expect(missingRatingNights(box, [{ date: "2026-12-20", team: "BOS", playerId: 1, defRating: 101 }, { date: "2026-12-21", team: "BOS", playerId: 1, defRating: null }], gap())).toEqual(["2026-12-21"]);
  });
});

describe("nightStatsDue", () => {
  const now = Date.parse("2027-01-01T18:00:00Z");
  const tip = (startsAt: string, status = "scheduled") => ({ startsAt, status });

  it("reads last night's figures in the daytime, with tonight's games still to come", () => {
    expect(nightStatsDue([tip("2027-01-01T03:00:00Z", "final"), tip("2027-01-02T00:00:00Z")], { now, triedAt: 0 })).toBe(true);
  });
  it("waits when a game tips within two hours", () => {
    expect(nightStatsDue([tip("2027-01-01T19:30:00Z")], { now, triedAt: 0 })).toBe(false);
  });
  it("waits half an hour after a try", () => {
    expect(nightStatsDue([], { now, triedAt: now - 29 * 60_000 })).toBe(false);
    expect(nightStatsDue([], { now, triedAt: now - 30 * 60_000 })).toBe(true);
  });
});
