import { describe, expect, it } from "vitest";
import type { SavedGameId } from "./fixtures/nba/realGoat";
import type { SavedPlay, SavedPlayGame } from "./fixtures/nba/realPlays";
import type { RealScheduleRow } from "./fixtures/nba/realSchedule";
import {
  combineNbaPlayPages,
  liveTapeTailFits,
  mergeLiveTapeTail,
  mergeNbaPlayBodies,
  mergeNbaPlayTapes,
  nbaCheckpointKey,
  nbaFinalsMissingTape,
  nbaLiveTapeStart,
  nbaTapeFromCheckpoint,
  nbaTapeHeld,
  nbaTapeNeedsVendor,
  nbaTapeShouldReplace,
  nbaTapesDue,
  type NbaPlayPage,
} from "./nbaPlaysKeep";

const lastNight = "2026-12-24";
const today = "2026-12-25";

function row(partial: Partial<RealScheduleRow> & Pick<RealScheduleRow, "date" | "away" | "home" | "status">): RealScheduleRow {
  return {
    startsAt: `${partial.date}T00:00:00.000Z`,
    awayScore: partial.status === "final" ? 110 : partial.status === "live" ? 80 : null,
    homeScore: partial.status === "final" ? 104 : partial.status === "live" ? 78 : null,
    season: 2026,
    ...partial,
  };
}

function id(partial: Pick<SavedGameId, "vendorId" | "date" | "away" | "home">): SavedGameId {
  return { season: 2026, state: "final", ...partial };
}

function play(order: number, clock = "12:00"): SavedPlay {
  return {
    order,
    type: "Jumpball",
    text: "Tip",
    homeScore: 0,
    awayScore: 0,
    period: 1,
    clock,
    scoring: false,
    shooting: false,
    scoreValue: 0,
    pointsAttempted: null,
    team: null,
    x: null,
    y: null,
    participants: [],
    names: [],
  };
}

function tape(
  partial: Pick<SavedPlayGame, "vendorId" | "date" | "away" | "home"> & Pick<SavedPlayGame, "held">,
  plays = 1,
): SavedPlayGame {
  return { ...partial, plays: Array.from({ length: plays }, (_, index) => play(index + 1)) };
}

describe("NBA tapes still missing", () => {
  it("asks last night first, then today, then older finals newest date first", () => {
    const schedule = [
      row({ date: "2026-12-20", away: "BOS", home: "NYK", status: "final", startsAt: "2026-12-20T00:00:00.000Z" }),
      row({ date: "2026-12-23", away: "MIA", home: "CHI", status: "final", startsAt: "2026-12-23T00:30:00.000Z" }),
      row({ date: today, away: "LAL", home: "DEN", status: "final", startsAt: "2026-12-25T20:00:00.000Z" }),
      row({ date: lastNight, away: "OKC", home: "PHX", status: "final", startsAt: "2026-12-25T01:00:00.000Z" }),
      row({ date: lastNight, away: "SAS", home: "BKN", status: "final", startsAt: "2026-12-24T23:00:00.000Z" }),
    ];
    const ids = schedule.map((game, index) => id({ vendorId: index + 1, date: game.date, away: game.away, home: game.home }));
    expect(nbaFinalsMissingTape(schedule, ids, [], lastNight, today).map((game) => `${game.away}@${game.home}`)).toEqual([
      "OKC@PHX",
      "SAS@BKN",
      "LAL@DEN",
      "MIA@CHI",
      "BOS@NYK",
    ]);
  });

  it("skips a scheduled game and a final that already has a frozen tape", () => {
    const schedule = [
      row({ date: lastNight, away: "OKC", home: "PHX", status: "final" }),
      row({ date: lastNight, away: "SAS", home: "BKN", status: "live", awayScore: 80, homeScore: 78 }),
      row({ date: today, away: "LAL", home: "DEN", status: "scheduled" }),
      row({ date: "2026-12-23", away: "MIA", home: "CHI", status: "final" }),
    ];
    const ids = [
      id({ vendorId: 1, date: lastNight, away: "OKC", home: "PHX" }),
      id({ vendorId: 2, date: lastNight, away: "SAS", home: "BKN" }),
      id({ vendorId: 3, date: today, away: "LAL", home: "DEN" }),
      id({ vendorId: 4, date: "2026-12-23", away: "MIA", home: "CHI" }),
    ];
    const saved = [tape({ vendorId: 4, date: "2026-12-23", away: "MIA", home: "CHI" })];
    expect(nbaFinalsMissingTape(schedule, ids, saved, lastNight, today).map((game) => game.vendorId)).toEqual([1]);
  });

  it("treats an empty tape as still missing", () => {
    const schedule = [row({ date: lastNight, away: "OKC", home: "PHX", status: "final" })];
    const ids = [id({ vendorId: 1, date: lastNight, away: "OKC", home: "PHX" })];
    const saved = [tape({ vendorId: 1, date: lastNight, away: "OKC", home: "PHX" }, 0)];
    expect(nbaFinalsMissingTape(schedule, ids, saved, lastNight, today)).toHaveLength(1);
  });
});

describe("NBA tapes due", () => {
  it("asks for a live game even when a tape is already saved, and leaves a scheduled game alone", () => {
    const schedule = [
      row({ date: today, away: "SAS", home: "NYK", status: "live", startsAt: "2026-12-25T17:00:00.000Z" }),
      row({ date: today, away: "MIA", home: "BOS", status: "scheduled", startsAt: "2026-12-25T19:30:00.000Z" }),
    ];
    const ids = [
      id({ vendorId: 1, date: today, away: "SAS", home: "NYK" }),
      id({ vendorId: 2, date: today, away: "MIA", home: "BOS" }),
    ];
    const saved = [tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 4)];
    expect(nbaTapesDue(schedule, ids, saved, lastNight, today).map((game) => game.vendorId)).toEqual([1]);
  });

  it("puts live games first, latest tip first, then missing finals", () => {
    const schedule = [
      row({ date: lastNight, away: "OKC", home: "PHX", status: "final", startsAt: "2026-12-25T01:00:00.000Z" }),
      row({ date: today, away: "SAS", home: "NYK", status: "live", startsAt: "2026-12-25T17:00:00.000Z" }),
      row({ date: today, away: "MIA", home: "BOS", status: "live", startsAt: "2026-12-25T19:30:00.000Z" }),
    ];
    const ids = schedule.map((game, index) => id({ vendorId: index + 1, date: game.date, away: game.away, home: game.home }));
    expect(nbaTapesDue(schedule, ids, [], lastNight, today).map((game) => `${game.away}@${game.home}`)).toEqual([
      "MIA@BOS",
      "SAS@NYK",
      "OKC@PHX",
    ]);
  });

  it("asks again for a final whose tape was held while live, and freezes a final-held tape", () => {
    const schedule = [
      row({ date: today, away: "SAS", home: "NYK", status: "final" }),
      row({ date: today, away: "MIA", home: "BOS", status: "final" }),
      row({ date: "2026-12-23", away: "CHI", home: "ORL", status: "final" }),
    ];
    const ids = [
      id({ vendorId: 1, date: today, away: "SAS", home: "NYK" }),
      id({ vendorId: 2, date: today, away: "MIA", home: "BOS" }),
      id({ vendorId: 3, date: "2026-12-23", away: "CHI", home: "ORL" }),
    ];
    const saved = [
      tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 8),
      tape({ vendorId: 2, date: today, away: "MIA", home: "BOS", held: "final" }, 8),
      tape({ vendorId: 3, date: "2026-12-23", away: "CHI", home: "ORL" }, 8),
    ];
    expect(nbaTapeHeld(saved[2])).toBe("final");
    expect(nbaTapesDue(schedule, ids, saved, lastNight, today).map((game) => game.vendorId)).toEqual([1]);
  });
});

describe("NBA tape merge", () => {
  it("keeps a frozen tape and adds a new one", () => {
    const saved = [tape({ vendorId: 1, date: lastNight, away: "SAS", home: "BKN" })];
    const incoming = [
      tape({ vendorId: 1, date: lastNight, away: "SAS", home: "BKN" }, 3),
      tape({ vendorId: 2, date: lastNight, away: "OKC", home: "PHX" }),
    ];
    const merged = mergeNbaPlayTapes(saved, incoming);
    expect(merged.map((row) => row.vendorId)).toEqual([1, 2]);
    expect(merged[0]?.plays).toHaveLength(1);
    expect(merged[1]?.plays).toHaveLength(1);
  });

  it("replaces a live tape when the incoming list grew, and keeps it when the incoming list is shorter", () => {
    const saved = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 2);
    const grown = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 4);
    const shorter = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 1);
    expect(nbaTapeShouldReplace(saved, grown)).toBe(true);
    expect(nbaTapeShouldReplace(saved, shorter)).toBe(false);
    expect(mergeNbaPlayTapes([saved], [grown])[0]?.plays).toHaveLength(4);
    expect(mergeNbaPlayTapes([saved], [shorter])[0]?.plays).toHaveLength(2);
  });

  it("replaces a live tape of the same length when the last play moved on", () => {
    const saved = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 2);
    const later = {
      ...saved,
      plays: [play(1), { ...play(2, "11:40"), awayScore: 2 }],
    };
    expect(nbaTapeShouldReplace(saved, later)).toBe(true);
    expect(mergeNbaPlayTapes([saved], [later])[0]?.plays[1]?.clock).toBe("11:40");
  });

  it("writes held final on a freeze even when the play list did not grow", () => {
    const saved = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 2);
    const frozen = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "final" }, 2);
    expect(nbaTapeShouldReplace(saved, frozen)).toBe(true);
    expect(mergeNbaPlayTapes([saved], [frozen])[0]?.held).toBe("final");
  });

  it("does not drop a saved tape when the incoming list is empty", () => {
    const saved = [tape({ vendorId: 9, date: "2026-12-23", away: "MIA", home: "CHI" })];
    expect(mergeNbaPlayTapes(saved, [])).toEqual(saved);
  });

  it("writes a live tape again when only the last-page cursor is new", () => {
    const saved = tape({ vendorId: 1, date: today, away: "SAS", home: "NYK", held: "live" }, 2);
    const marked = { ...saved, pageCursor: 100 };
    expect(nbaTapeShouldReplace(saved, marked)).toBe(true);
    expect(mergeNbaPlayTapes([saved], [marked])[0]?.pageCursor).toBe(100);
  });
});

describe("NBA live tape tail", () => {
  it("starts a later refresh at the saved last-page cursor", () => {
    const saved = { ...tape({ vendorId: 1, date: today, away: "MIA", home: "BOS", held: "live" }, 4), pageCursor: 300 };
    expect(nbaLiveTapeStart(saved)).toBe(300);
    expect(nbaLiveTapeStart(tape({ vendorId: 1, date: today, away: "MIA", home: "BOS", held: "live" }, 4))).toBeUndefined();
  });

  it("joins a last page onto the plays already saved, and rejects a gap", () => {
    const saved = [play(1), play(2), play(3)];
    const tail = [play(3, "11:40"), play(4)];
    expect(liveTapeTailFits(saved, tail)).toBe(true);
    expect(mergeLiveTapeTail(saved, tail).map((row) => row.order)).toEqual([1, 2, 3, 4]);
    expect(mergeLiveTapeTail(saved, tail)[2]?.clock).toBe("11:40");
    expect(liveTapeTailFits(saved, [play(6)])).toBe(false);
  });

  it("joins a last-page body onto the checkpoint already saved", () => {
    const joined = mergeNbaPlayBodies({ data: [{ order: 1 }, { order: 2 }, { order: 3 }] }, { data: [{ order: 3, clock: "11:40" }, { order: 4 }] });
    expect(joined).toEqual({ data: [{ order: 1 }, { order: 2 }, { order: 3, clock: "11:40" }, { order: 4 }] });
  });
});

describe("NBA tape checkpoint", () => {
  const game = { vendorId: 11, date: lastNight, away: "OKC", home: "PHX", startsAt: "2026-12-25T01:00:00.000Z", status: "final" as const };

  it("rebuilds a tape from a saved BallDontLie body with no vendor call", () => {
    const page: NbaPlayPage = {
      key: nbaCheckpointKey(11),
      source: "balldontlie",
      body: {
        data: [
          {
            order: 1,
            period: 1,
            type: "Jumpball",
            text: "Tip",
            home_score: 0,
            away_score: 0,
            clock: "12:00",
            scoring_play: false,
            shooting_play: false,
            score_value: 0,
            coordinate_x: null,
            coordinate_y: null,
            participants: [],
          },
        ],
      },
    };
    const rebuilt = nbaTapeFromCheckpoint(game, page);
    expect(rebuilt?.plays).toHaveLength(1);
    expect(rebuilt?.plays[0]?.x).toBeNull();
    expect(rebuilt?.held).toBe("final");
    expect(nbaTapeNeedsVendor(game, new Map([[page.key, page]]))).toBe(false);
  });

  it("asks the vendor when the checkpoint has no body, or the body has no plays", () => {
    expect(nbaTapeNeedsVendor(game, new Map())).toBe(true);
    const empty: NbaPlayPage = { key: nbaCheckpointKey(11), source: "balldontlie", body: { data: [] } };
    expect(nbaTapeFromCheckpoint(game, empty)).toBeNull();
    expect(nbaTapeNeedsVendor(game, new Map([[empty.key, empty]]))).toBe(true);
  });

  it("asks the vendor again for a live refresh and for a final freeze of a live-held tape", () => {
    const page: NbaPlayPage = {
      key: nbaCheckpointKey(11),
      source: "balldontlie",
      body: { data: [{ order: 1, period: 1, type: "Jumpball", text: "Tip", home_score: 0, away_score: 0, clock: "12:00" }] },
    };
    const live = { ...game, status: "live" as const };
    const heldLive = tape({ vendorId: 11, date: lastNight, away: "OKC", home: "PHX", held: "live" });
    expect(nbaTapeNeedsVendor(live, new Map([[page.key, page]]))).toBe(true);
    expect(nbaTapeFromCheckpoint(live, page)?.held).toBe("live");
    expect(nbaTapeNeedsVendor(game, new Map([[page.key, page]]), heldLive)).toBe(true);
  });

  it("joins every BallDontLie page so a later cursor is not dropped", () => {
    const joined = combineNbaPlayPages([
      { data: [{ order: 1 }], meta: { next_cursor: 2 } },
      { data: [{ order: 2 }] },
    ]);
    expect(joined).toEqual({ data: [{ order: 1 }, { order: 2 }] });
  });
});
