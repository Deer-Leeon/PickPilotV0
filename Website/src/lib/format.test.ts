import { describe, expect, it } from "vitest";
import { formatGameCount, formatMonthDay, formatSlateDate } from "./format";

describe("formatMonthDay", () => {
  it("names the month and leaves the day under it", () => {
    expect(formatMonthDay("2026-01-05")).toEqual({ month: "Jan", day: "5" });
    expect(formatMonthDay("2026-11-24")).toEqual({ month: "Nov", day: "24" });
    expect(formatMonthDay("2026-12-01")).toEqual({ month: "Dec", day: "1" });
  });
});

describe("formatSlateDate", () => {
  it("calls today Tonight and names other nights by weekday", () => {
    expect(formatSlateDate({ date: "2026-11-14", isToday: true, live: true, gameCount: 6 })).toBe("Tonight");
    expect(formatSlateDate({ date: "2026-12-10", isToday: true, live: false, gameCount: 13 })).toBe("Thu Dec 10");
    expect(formatSlateDate({ date: "2026-11-14", isToday: false, live: false, gameCount: 6 })).toBe("Sat Nov 14");
  });

  it("counts the games in the singular for one", () => {
    expect(formatGameCount({ date: "2026-11-14", isToday: false, live: false, gameCount: 1 })).toBe("1 game");
    expect(formatGameCount({ date: "2026-11-14", isToday: false, live: false, gameCount: 6 })).toBe("6 games");
  });
});
