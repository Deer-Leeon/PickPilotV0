import { describe, expect, it } from "vitest";
import { formatGameCount, formatGamesBehind, formatMonthDay, formatOrdinal, formatSlateDate, formatStreak, formatWeekday, formatWeekdayDate, formatWinPct } from "./format";

describe("formatStreak", () => {
  it("writes the side and the length", () => {
    expect(formatStreak({ side: "W", length: 3 })).toBe("W3");
    expect(formatStreak({ side: "L", length: 1 })).toBe("L1");
  });
});

describe("formatWinPct", () => {
  it("drops the leading zero and keeps three places", () => {
    expect(formatWinPct(0.72)).toBe(".720");
    expect(formatWinPct(2 / 3)).toBe(".667");
    expect(formatWinPct(0)).toBe(".000");
    expect(formatWinPct(1)).toBe("1.000");
  });
});

describe("formatGamesBehind", () => {
  it("shows the leader as a dash and half games with one place", () => {
    expect(formatGamesBehind(0)).toBe("—");
    expect(formatGamesBehind(2.5)).toBe("2.5");
    expect(formatGamesBehind(3)).toBe("3");
  });
});

describe("formatOrdinal", () => {
  it("writes the place in words", () => {
    expect(formatOrdinal(1)).toBe("1st");
    expect(formatOrdinal(2)).toBe("2nd");
    expect(formatOrdinal(3)).toBe("3rd");
    expect(formatOrdinal(11)).toBe("11th");
    expect(formatOrdinal(12)).toBe("12th");
    expect(formatOrdinal(13)).toBe("13th");
    expect(formatOrdinal(21)).toBe("21st");
  });

  it("leaves a missing rank out", () => {
    expect(formatOrdinal(0)).toBeNull();
    expect(formatOrdinal(1.5)).toBeNull();
  });
});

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
    expect(formatGameCount({ gameCount: 1 })).toBe("1 game");
    expect(formatGameCount({ gameCount: 6 })).toBe("6 games");
  });
});

describe("formatWeekday", () => {
  it("names the day of the week, and the dated form starts with it", () => {
    expect(formatWeekday("2026-11-14")).toBe("Sat");
    expect(formatWeekday("2026-12-30")).toBe("Wed");
    expect(formatWeekdayDate("2026-11-14")).toBe("Sat Nov 14");
  });
});
