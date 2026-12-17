import { describe, expect, it } from "vitest";
import type { SlateDate } from "@/data/types";
import { easternSlateDay, playerSlate, returnToSlate, slateJump } from "./slateDate";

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

  it("opens on the newest night that has a roster", () => {
    const page = playerSlate(slate, populated);
    expect(page.date).toBe("2026-12-13");
    expect(page.today).toBe("2026-12-13");
    expect(page.dates.map((entry) => entry.date)).toEqual(["2026-12-11", "2026-12-13"]);
    expect(page.dates.find((entry) => entry.isToday)?.date).toBe("2026-12-13");
  });

  it("keeps a night that has a roster", () => {
    expect(playerSlate(slate, populated, "2026-12-11").date).toBe("2026-12-11");
  });

  it("replaces a night with no roster with the newest one", () => {
    expect(playerSlate(slate, populated, "2026-12-16").date).toBe("2026-12-13");
    expect(playerSlate(slate, populated, "2026-12-12").date).toBe("2026-12-13");
  });
});

describe("easternSlateDay", () => {
  it("uses the Eastern calendar day, including across midnight UTC", () => {
    expect(easternSlateDay(new Date("2026-12-10T15:00:00.000Z"))).toBe("2026-12-10");
    expect(easternSlateDay(new Date("2026-12-10T04:30:00.000Z"))).toBe("2026-12-09");
  });
});
