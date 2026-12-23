import { describe, expect, it } from "vitest";
import type { SlateDate } from "@/data/types";
import { dayNumber, easternSlateDay, nightForGameId, playerNightRequest, playerSlate, returnToSlate, shiftDay, slateJump } from "./slateDate";

describe("dayNumber and shiftDay", () => {
  it("counts whole days across a month and a year end", () => {
    expect(dayNumber("2027-01-01") - dayNumber("2026-12-30")).toBe(2);
    expect(shiftDay("2026-12-30", 3)).toBe("2027-01-02");
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
  });
});

const dates: SlateDate[] = [
  { date: "2026-12-08", isToday: false, live: false, gameCount: 2 },
  { date: "2026-12-10", isToday: true, live: true, gameCount: 13 },
  { date: "2026-12-11", isToday: false, live: false, gameCount: 1 },
];

const offDay: SlateDate[] = dates.map((entry) => ({ ...entry, live: false }));

describe("returnToSlate", () => {
  it("points at the current night from any other night", () => {
    expect(returnToSlate(dates, "2026-12-08")).toBe("2026-12-10");
    expect(returnToSlate(dates, "2026-12-11")).toBe("2026-12-10");
  });

  it("stays quiet when the page is already on that night", () => {
    expect(returnToSlate(dates, "2026-12-10")).toBeNull();
  });
});

describe("slateJump", () => {
  it("says Tonight when the current night is today", () => {
    expect(slateJump(dates, "2026-12-08")).toEqual({ date: "2026-12-10", label: "Tonight" });
    expect(slateJump(dates, "2026-12-10")).toBeNull();
  });

  it("names the next game day when today has none", () => {
    expect(slateJump(offDay, "2026-12-08")).toEqual({ date: "2026-12-10", label: "Thu Dec 10" });
    expect(slateJump(offDay, "2026-12-10")).toBeNull();
  });
});

describe("playerSlate", () => {
  const slate: SlateDate[] = [
    { date: "2026-12-11", isToday: false, live: false, gameCount: 5 },
    { date: "2026-12-13", isToday: false, live: false, gameCount: 8 },
    { date: "2026-12-16", isToday: true, live: true, gameCount: 6 },
  ];
  const populated = new Set(["2026-12-11", "2026-12-13"]);

  it("opens on tonight when it has a roster, even with a later one saved", () => {
    const nights = [...slate, { date: "2026-12-18", isToday: false, live: false, gameCount: 5 }];
    const page = playerSlate(nights, new Set(["2026-12-13", "2026-12-16", "2026-12-18"]));
    expect(page.date).toBe("2026-12-16");
    expect(page.today).toBe("2026-12-16");
    expect(slateJump(page.dates, "2026-12-18")).toEqual({ date: "2026-12-16", label: "Tonight" });
    expect(playerSlate(nights, new Set(["2026-12-13", "2026-12-18"])).date).toBe("2026-12-18");
  });

  it("opens on the latest night before tonight when none is ahead", () => {
    const page = playerSlate(slate, populated);
    expect(page.date).toBe("2026-12-13");
    expect(page.today).toBe("2026-12-13");
    expect(page.dates.map((entry) => entry.date)).toEqual(["2026-12-11", "2026-12-13"]);
    expect(page.dates.find((entry) => entry.isToday)?.date).toBe("2026-12-13");
  });

  it("keeps a night that has a roster", () => {
    expect(playerSlate(slate, populated, "2026-12-11").date).toBe("2026-12-11");
  });

  it("replaces a night with no roster with the current one", () => {
    expect(playerSlate(slate, populated, "2026-12-16").date).toBe("2026-12-13");
    expect(playerSlate(slate, populated, "2026-12-12").date).toBe("2026-12-13");
  });

  it("opens the named game's night when the date is left out", () => {
    expect(playerNightRequest(undefined, "2026-12-11")).toBe("2026-12-11");
    expect(playerSlate(slate, populated, playerNightRequest(undefined, "2026-12-11")).date).toBe("2026-12-11");
  });

  it("keeps the named date when a game is also named", () => {
    expect(playerNightRequest("2026-12-13", "2026-12-11")).toBe("2026-12-13");
  });
});

describe("nightForGameId", () => {
  const games = [
    { id: "tor-was", date: "2026-10-23", startsAt: "2026-10-23T23:00:00.000Z" },
    { id: "tor-was", date: "2026-12-22", startsAt: "2026-12-23T00:00:00.000Z" },
    { id: "was-tor", date: "2026-12-30", startsAt: "2026-12-31T00:00:00.000Z" },
  ];

  it("picks tonight when those clubs play tonight", () => {
    expect(nightForGameId(games, "tor-was", "2026-12-22")).toBe("2026-12-22");
  });

  it("picks the next meeting when tonight is a different night", () => {
    expect(nightForGameId(games, "tor-was", "2026-12-10")).toBe("2026-12-22");
  });

  it("picks the last meeting when every one is already past", () => {
    expect(nightForGameId(games, "tor-was", "2026-12-25")).toBe("2026-12-22");
  });
});

describe("easternSlateDay", () => {
  it("uses the Eastern calendar day, including across midnight UTC", () => {
    expect(easternSlateDay(new Date("2026-12-10T15:00:00.000Z"))).toBe("2026-12-10");
    expect(easternSlateDay(new Date("2026-12-10T04:30:00.000Z"))).toBe("2026-12-09");
  });
});
