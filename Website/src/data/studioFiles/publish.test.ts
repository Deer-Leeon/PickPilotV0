import { describe, expect, it } from "vitest";
import { ensureSavedNbaFromFiles } from "../savedNba";
import { readNbaPlayTapes } from "./build";
import { changedNights, dailyPassDue, expiredFiles, fullPassDue, PUBLISH_BUILD, mergeFiles, nextRevision, nbaPlaysDigest, parsePublishState, publishInputs, rebuildDue, NEW_STATE, type PublishInputs } from "./publish";
import { publishWait } from "./publishWait";

const NIGHTS = ["2026-12-20", "2026-12-22", "2026-12-23", "2026-12-28", "2027-01-05"];
const TODAY = "2026-12-23";
const inputs = (change: Partial<Record<string, { own?: string; played?: string }>> = {}, current = "c"): PublishInputs => ({
  nights: Object.fromEntries(NIGHTS.map((date) => [date, { own: "o", played: "p", ...change[date] }])),
  current,
  plays: "tapes",
});
const due = (now: PublishInputs) => changedNights(inputs(), now, NIGHTS, TODAY);

describe("changedNights", () => {
  it("is every night the first time, and none when nothing changed", () => {
    expect(changedNights(null, inputs(), NIGHTS, TODAY)).toEqual(NIGHTS);
    expect(due(inputs())).toEqual([]);
  });

  it("is one night for a price", () => {
    expect(due(inputs({ "2026-12-22": { own: "new" } }))).toEqual(["2026-12-22"]);
  });

  it("is that night through the coming week for a result", () => {
    expect(due(inputs({ "2026-12-22": { played: "new" } }))).toEqual(["2026-12-22", "2026-12-23", "2026-12-28"]);
  });

  it("is today through the coming week for an injury or an average", () => {
    expect(due(inputs({}, "new"))).toEqual(["2026-12-23", "2026-12-28"]);
  });
});

describe("the manifest", () => {
  it("puts new names over old ones and drops a night that left the season", () => {
    expect(mergeFiles({ shell: "a", "night/2026-12-20": "b", "night/2026-12-21": "c" }, { shell: "d" }, NIGHTS)).toEqual({ shell: "d", "night/2026-12-20": "b" });
  });

  it("keeps a current game tape and drops one whose night left the season", () => {
    expect(
      mergeFiles(
        { "game/2026-12-23/sas-bkn": "old", "game/2026-12-21/nyk-bos": "gone", "night/2026-12-20": "b" },
        {},
        NIGHTS,
        false,
      ),
    ).toEqual({ "game/2026-12-23/sas-bkn": "old", "night/2026-12-20": "b" });
    expect(mergeFiles({ "game/2026-12-23/sas-bkn": "old" }, { "game/2026-12-23/sas-bkn": "new" }, NIGHTS, true)).toEqual({
      "game/2026-12-23/sas-bkn": "new",
    });
  });

  it("always moves the revision forward", () => {
    expect(nextRevision(null, 5_000)).toBe(5);
    expect(nextRevision({ format: 1, revision: 9, files: {} }, 5_000)).toBe(10);
  });
});

it("removes a file only after two full passes without a use", () => {
  expect(expiredFiles(["a", "b"], ["b", "c"])).toEqual(["b"]);
});

it("changes when the plays digest changes", () => {
  const saved = ensureSavedNbaFromFiles();
  const tapes = readNbaPlayTapes();
  expect(publishInputs(saved, tapes).plays).not.toBe(publishInputs(saved, []).plays);
  expect(publishInputs(saved, tapes).plays).toBe(publishInputs(saved, tapes).plays);
});

it("changes when a live tape is rewritten", () => {
  const play = (order: number) => ({
    order,
    type: "Jumpball",
    text: "Tip",
    homeScore: 0,
    awayScore: 0,
    period: 1,
    clock: "12:00",
    scoring: false,
    shooting: false,
    scoreValue: 0,
    pointsAttempted: null,
    team: null,
    x: null,
    y: null,
    participants: [] as number[],
    names: [] as string[],
  });
  const first = { vendorId: 1, date: "2026-12-25", away: "SAS", home: "NYK", held: "live" as const, plays: [play(1)] };
  const grown = { ...first, plays: [play(1), play(2)] };
  expect(nbaPlaysDigest([first])).not.toBe(nbaPlaysDigest([grown]));
});

it("starts over when the state is unreadable or from another format", () => {
  expect(parsePublishState("{")).toBe(NEW_STATE);
  expect(parsePublishState('{"format":-1}')).toBe(NEW_STATE);
});

it("builds every night again soon after the build number is raised", () => {
  const now = 1_000_000_000;
  const recent = { ...NEW_STATE, fullAt: now - 60_000 };
  expect(rebuildDue(recent)).toBe(true);
  expect(rebuildDue({ ...recent, build: PUBLISH_BUILD })).toBe(false);
  expect(dailyPassDue(recent, now)).toBe(true);
  expect(dailyPassDue({ ...recent, build: PUBLISH_BUILD }, now)).toBe(false);
  expect(dailyPassDue({ ...recent, build: PUBLISH_BUILD }, now + 21 * 60 * 60_000)).toBe(true);
  // An early pass must not clear out files a page may still be reading.
  expect(fullPassDue(recent, now)).toBe(false);
});

it("waits longer after each failed publish", () => {
  expect([0, 1, 2, 9].map((failures) => publishWait(failures) / 1000)).toEqual([0, 15, 30, 300]);
});

it("rebuilds the night whose tracking arrived", () => {
  const saved = ensureSavedNbaFromFiles();
  const last = saved.tracking.at(-1)!;
  const before = publishInputs({ ...saved, tracking: saved.tracking.slice(0, -1) }, []);
  const after = publishInputs(saved, []);
  expect(after.nights[last.date]!.played).not.toBe(before.nights[last.date]!.played);
  expect(after.nights[last.date]!.own).toBe(before.nights[last.date]!.own);
});
