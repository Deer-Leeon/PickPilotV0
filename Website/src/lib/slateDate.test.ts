import { describe, expect, it } from "vitest";
import type { SlateDate } from "@/data/types";
import { easternSlateDay, returnToSlate, slateJump } from "./slateDate";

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

describe("easternSlateDay", () => {
  it("uses the Eastern calendar day, including across midnight UTC", () => {
    expect(easternSlateDay(new Date("2026-12-10T15:00:00.000Z"))).toBe("2026-12-10");
    expect(easternSlateDay(new Date("2026-12-10T04:30:00.000Z"))).toBe("2026-12-09");
  });
});
