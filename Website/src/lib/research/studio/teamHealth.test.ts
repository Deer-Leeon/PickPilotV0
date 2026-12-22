import { describe, expect, it } from "vitest";
import { clubGame, formatWeighedMinutes, meterFill, weighedMinutes } from "./teamHealth";

const row = (status: "OUT" | "DOUBTFUL" | "QUESTIONABLE" | "PROBABLE", minutes: number | null) => ({ status, minutes });

describe("weighedMinutes", () => {
  it("counts an out player for more than the same player questionable", () => {
    expect(weighedMinutes([row("OUT", 32)])).toBe(32);
    expect(weighedMinutes([row("QUESTIONABLE", 32)])).toBe(16);
    expect(weighedMinutes([row("OUT", 32)])!).toBeGreaterThan(weighedMinutes([row("QUESTIONABLE", 32)])!);
  });

  it("weights doubtful and probable between out and a lighter status", () => {
    expect(weighedMinutes([row("DOUBTFUL", 32)])).toBe(24);
    expect(weighedMinutes([row("PROBABLE", 32)])).toBe(8);
  });

  it("leaves a null minute out of the sum", () => {
    expect(weighedMinutes([row("OUT", 32), row("QUESTIONABLE", null)])).toBe(32);
  });

  it("has no figure for an empty report, or when every minute is missing", () => {
    expect(weighedMinutes([])).toBeNull();
    expect(weighedMinutes([row("OUT", null), row("PROBABLE", null)])).toBeNull();
  });

  it("keeps a fractional total", () => {
    expect(weighedMinutes([row("PROBABLE", 10)])).toBe(2.5);
  });
});

describe("meterFill", () => {
  it("scales both clubs to the larger weighed total", () => {
    expect(meterFill(40, 20)).toBe(1);
    expect(meterFill(20, 40)).toBe(0.5);
  });

  it("has no length when this club has no figure", () => {
    expect(meterFill(null, 10)).toBeNull();
    expect(meterFill(null, null)).toBeNull();
  });
});

describe("formatWeighedMinutes", () => {
  it("keeps a tenth, and drops it when the figure is whole", () => {
    expect(formatWeighedMinutes(67.44)).toBe("67.4 min");
    expect(formatWeighedMinutes(32)).toBe("32 min");
  });
});

describe("clubGame", () => {
  const game = (date: string, status: string, startsAt = `${date}T00:00:00Z`) => ({ date, status, startsAt });

  it("takes the soonest game that has not started", () => {
    const games = [game("2026-12-10", "final"), game("2026-12-18", "scheduled"), game("2026-12-20", "scheduled")];
    expect(clubGame(games, () => true)?.date).toBe("2026-12-18");
  });

  it("falls back to the most recent saved game", () => {
    const games = [game("2026-12-10", "final"), game("2026-12-13", "final")];
    expect(clubGame(games, () => true)?.date).toBe("2026-12-13");
  });

  it("is null when the club has no saved game", () => {
    expect(clubGame([game("2026-12-13", "final")], () => false)).toBeNull();
  });
});
