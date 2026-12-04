import { describe, expect, it } from "vitest";
import { formatGameCount, formatOrdinal, formatSlateDate } from "./format";

describe("formatSlateDate", () => {
  it("calls today Tonight and names other nights by weekday", () => {
    expect(formatSlateDate({ date: "2026-11-14", isToday: true, gameCount: 6 })).toBe("Tonight");
    expect(formatSlateDate({ date: "2026-11-14", isToday: false, gameCount: 6 })).toBe("Sat Nov 14");
  });

  it("counts the games in the singular for one", () => {
    expect(formatGameCount({ date: "2026-11-14", isToday: false, gameCount: 1 })).toBe("1 game");
    expect(formatGameCount({ date: "2026-11-14", isToday: false, gameCount: 6 })).toBe("6 games");
  });
});

describe("formatOrdinal", () => {
  it("ends in st, nd, rd or th", () => {
    expect([1, 2, 3, 4, 10, 21, 22, 23, 30].map(formatOrdinal)).toEqual(["1st", "2nd", "3rd", "4th", "10th", "21st", "22nd", "23rd", "30th"]);
  });

  it("uses th for the teens", () => {
    expect([11, 12, 13, 111].map(formatOrdinal)).toEqual(["11th", "12th", "13th", "111th"]);
  });
});
