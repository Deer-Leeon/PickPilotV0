import { describe, expect, it } from "vitest";
import { changedNights, expiredFiles, mergeFiles, nextRevision, parsePublishState, NEW_STATE, type PublishInputs } from "./publish";
import { publishWait } from "./publishWait";

const NIGHTS = ["2026-12-20", "2026-12-22", "2026-12-23", "2026-12-28", "2027-01-05"];
const TODAY = "2026-12-23";
const inputs = (change: Partial<Record<string, { own?: string; played?: string }>> = {}, current = "c"): PublishInputs => ({
  nights: Object.fromEntries(NIGHTS.map((date) => [date, { own: "o", played: "p", ...change[date] }])),
  current,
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

  it("always moves the revision forward", () => {
    expect(nextRevision(null, 5_000)).toBe(5);
    expect(nextRevision({ format: 1, revision: 9, files: {} }, 5_000)).toBe(10);
  });
});

it("removes a file only after two full passes without a use", () => {
  expect(expiredFiles(["a", "b"], ["b", "c"])).toEqual(["b"]);
});

it("starts over when the state is unreadable or from another format", () => {
  expect(parsePublishState("{")).toBe(NEW_STATE);
  expect(parsePublishState('{"format":-1}')).toBe(NEW_STATE);
});

it("waits longer after each failed publish", () => {
  expect([0, 1, 2, 9].map((failures) => publishWait(failures) / 1000)).toEqual([0, 15, 30, 300]);
});
