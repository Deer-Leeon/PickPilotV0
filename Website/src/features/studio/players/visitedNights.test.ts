import { beforeEach, describe, expect, it } from "vitest";
import type { PlayerResearch } from "@/data/types";
import {
  VISITED_NIGHT_LIMIT,
  clearVisitedNights,
  mergeVisitedResearch,
  noteNightVersions,
  notePaintedNight,
  peekVisitedNight,
  rememberVisitedNight,
  subscribeVisitedNights,
  visitedNightMark,
  type VisitedNight,
} from "./visitedNights";

function research(id: string): PlayerResearch {
  return { player: { id } } as PlayerResearch;
}

const EMPTY: never[] = [];

function night(date: string, version = "v1", ids: readonly string[] = []): VisitedNight {
  return { date, version, today: "2026-12-25", games: EMPTY, matchups: EMPTY, rows: EMPTY, research: Object.fromEntries(ids.map((id) => [id, research(id)])) };
}

const DATES = ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23"];
const all = (version: string) => Object.fromEntries(DATES.map((date) => [date, version]));

describe("visitedNights", () => {
  beforeEach(() => {
    clearVisitedNights();
    noteNightVersions(all("v1"));
  });

  it("keeps a night through a publish that did not change it, and drops one it did", () => {
    rememberVisitedNight(night("2026-12-20"));
    rememberVisitedNight(night("2026-12-21"));
    noteNightVersions({ ...all("v1"), "2026-12-21": "v2" });
    expect(peekVisitedNight("2026-12-20")).not.toBeNull();
    expect(peekVisitedNight("2026-12-21")).toBeNull();
  });

  it("leaves the night on screen until the reader moves on", () => {
    rememberVisitedNight(night("2026-12-20"));
    notePaintedNight("2026-12-20");
    noteNightVersions(all("v2"));
    expect(peekVisitedNight("2026-12-20")?.version).toBe("v1");
    notePaintedNight("2026-12-21");
    expect(peekVisitedNight("2026-12-20")).toBeNull();
  });

  it("does not keep a night that arrives after a newer one was published", () => {
    noteNightVersions(all("v2"));
    rememberVisitedNight(night("2026-12-20", "v1"));
    expect(peekVisitedNight("2026-12-20")).toBeNull();
  });

  it("drops the oldest night past the limit", () => {
    for (const date of DATES) rememberVisitedNight(night(date));
    expect(DATES.filter((date) => peekVisitedNight(date))).toHaveLength(VISITED_NIGHT_LIMIT);
    expect(peekVisitedNight(DATES[0]!)).toBeNull();
  });

  it("keeps research already stored when the same night is written again", () => {
    rememberVisitedNight(night("2026-12-20", "v1", ["airious-bailey"]));
    const bailey = peekVisitedNight("2026-12-20")?.research["airious-bailey"];
    rememberVisitedNight(night("2026-12-20", "v1", ["james-harden"]));
    const held = peekVisitedNight("2026-12-20");
    expect(held?.research["airious-bailey"]).toBe(bailey);
    expect(held?.research["james-harden"]?.player.id).toBe("james-harden");
  });

  it("does not announce a write that changes nothing", () => {
    const held = night("2026-12-20", "v1", ["airious-bailey"]);
    rememberVisitedNight(held);
    let calls = 0;
    const stop = subscribeVisitedNights(() => (calls += 1));
    rememberVisitedNight(held);
    stop();
    expect(calls).toBe(0);
  });

  it("marks a change only for the watched night and players", () => {
    const mark = () => visitedNightMark("2026-12-20", ["airious-bailey"]);
    expect(mark()).toBe("");
    rememberVisitedNight(night("2026-12-20"));
    const before = mark();
    expect(before).not.toBe("");
    rememberVisitedNight(night("2026-12-21"));
    mergeVisitedResearch("2026-12-20", "v1", [research("james-harden")]);
    expect(mark()).toBe(before);
    mergeVisitedResearch("2026-12-20", "v1", [research("airious-bailey")]);
    expect(mark()).not.toBe(before);
  });

  it("adds a player only to the version he was loaded for", () => {
    rememberVisitedNight(night("2026-12-20"));
    mergeVisitedResearch("2026-12-20", "v0", [research("airious-bailey")]);
    expect(peekVisitedNight("2026-12-20")?.research).toEqual({});
    mergeVisitedResearch("2026-12-20", "v1", [research("airious-bailey")]);
    expect(peekVisitedNight("2026-12-20")?.research["airious-bailey"]).toBeDefined();
  });
});
