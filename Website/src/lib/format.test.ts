import { describe, expect, it } from "vitest";
import { formatGameCount, formatSlateDate } from "./format";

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
