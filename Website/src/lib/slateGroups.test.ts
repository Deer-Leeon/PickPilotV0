import { describe, expect, it } from "vitest";
import type { SlateDate } from "@/data/types";
import { groupSlateDates, slatePhases } from "./slateGroups";

function night(date: string, gameCount: number): SlateDate {
  return { date, isToday: false, live: false, gameCount };
}

describe("groupSlateDates", () => {
  it("splits a finished season into the regular season, the play-in and the playoffs", () => {
    const dates = [
      night("2026-03-30", 4),
      night("2026-03-31", 4),
      night("2026-04-02", 6),
      night("2026-04-04", 2),
      night("2026-04-05", 2),
      night("2026-04-07", 4),
      night("2026-05-02", 1),
      night("2026-06-13", 1),
    ];
    const groups = groupSlateDates(dates, 10);
    expect(groups.map((group) => [group.phase, group.label, group.short, group.dates.map((entry) => entry.date)])).toEqual([
      ["Regular season", "March", "Mar", ["2026-03-30", "2026-03-31"]],
      ["Regular season", "April", "Apr", ["2026-04-02"]],
      ["Play-in", "Play-in", "Play-in", ["2026-04-04", "2026-04-05"]],
      ["Playoffs", "April", "Playoffs", ["2026-04-07"]],
      ["Playoffs", "May", "May", ["2026-05-02"]],
      ["Playoffs", "June", "Jun", ["2026-06-13"]],
    ]);
    expect(slatePhases(groups).map((phase) => [phase.label, phase.months.map((month) => month.label)])).toEqual([
      ["Regular season", ["Mar", "Apr"]],
      ["Play-in", ["Apr"]],
      ["Playoffs", ["Apr", "May", "Jun"]],
    ]);
  });

  it("keeps a full slate after the 1,230th game in the regular season", () => {
    const dates = [night("2026-04-11", 6), night("2026-04-12", 15), night("2026-04-14", 2), night("2026-04-18", 4)];
    const groups = groupSlateDates(dates, 10);
    expect(groups.find((group) => group.label === "April" && group.phase === "Regular season")?.dates.map((entry) => entry.date)).toEqual([
      "2026-04-11",
      "2026-04-12",
    ]);
    expect(groups.find((group) => group.label === "Play-in")?.dates.map((entry) => entry.date)).toEqual(["2026-04-14"]);
  });

  it("calls the nights after the regular season playoffs when none of them has three games", () => {
    const groups = groupSlateDates([night("2026-04-12", 10), night("2026-06-03", 1), night("2026-06-13", 1)], 10);
    expect(groups.map((group) => group.label)).toEqual(["April", "June"]);
    expect(groups[1]?.phase).toBe("Playoffs");
  });

  it("leaves an in-progress season as the regular season, by month", () => {
    const groups = groupSlateDates([night("2026-10-20", 3), night("2026-11-02", 8), night("2026-12-10", 13)], 1230);
    expect(groups.map((group) => [group.phase, group.label])).toEqual([
      ["Regular season", "October"],
      ["Regular season", "November"],
      ["Regular season", "December"],
    ]);
    expect(slatePhases(groups)).toEqual([
      {
        id: "regular",
        label: "Regular season",
        groupId: "regular-2026-10",
        months: [
          { id: "regular-2026-10", label: "Oct" },
          { id: "regular-2026-11", label: "Nov" },
          { id: "regular-2026-12", label: "Dec" },
        ],
      },
    ]);
  });

  it("keeps an early October stretch before a four-day break as preseason", () => {
    const groups = groupSlateDates(
      [night("2025-10-04", 3), night("2025-10-05", 4), night("2025-10-21", 2), night("2025-10-22", 12)],
      1230,
    );
    expect(groups.map((group) => [group.phase, group.short, group.dates.map((entry) => entry.date)])).toEqual([
      ["Preseason", "Preseason", ["2025-10-04", "2025-10-05"]],
      ["Regular season", "Oct", ["2025-10-21", "2025-10-22"]],
    ]);
  });
});
