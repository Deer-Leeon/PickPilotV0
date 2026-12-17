import { describe, expect, it } from "vitest";
import { NBA_ARENAS } from "@/lib/arenas";
import { projectArena, stateShapes } from "./projection";
import { departureMark, flightThread, STATE_FILL, STATE_MARK_MAX, STATE_MARK_MIN, STATE_WASH, stateFillOpacity, stateMarkBox, statePaints } from "./stateMark";

function visitor(abbr: string, logoKey: string | null = null) {
  return { id: abbr.toLowerCase(), away: { team: { abbr, logoKey } } };
}

describe("flight thread", () => {
  it("uses the visitor's color, and the muted ink for a near-white primary", () => {
    expect(flightThread("BOS")).toBe(NBA_ARENAS.BOS.primaryColor);
    expect(flightThread("BKN")).toBe("var(--color-fg-muted)");
    expect(flightThread("ZZZ")).toBe("var(--color-fg-muted)");
  });
});

describe("departure state", () => {
  it("keeps Massachusetts among the shapes", () => {
    const massachusetts = stateShapes.find((shape) => shape.code === "MA");
    expect(massachusetts?.d.length).toBeGreaterThan(0);
    expect(massachusetts?.width).toBeGreaterThan(0);
    expect(massachusetts?.height).toBeGreaterThan(0);
  });

  it("names Massachusetts for a Celtics trip and nothing for a Raptors trip", () => {
    expect(departureMark(visitor("BOS", "1610612738"))).toEqual({
      code: "MA",
      color: NBA_ARENAS.BOS.primaryColor,
      wash: false,
      logoKey: "1610612738",
    });
    expect(departureMark(visitor("TOR", "1610612761"))).toBeNull();
    expect(departureMark(visitor("ZZZ"))).toBeNull();
  });

  it("washes a near-white primary and fills every other club color", () => {
    const nets = departureMark(visitor("BKN"));
    expect(nets?.code).toBe("NY");
    expect(nets?.wash).toBe(true);
    expect(stateFillOpacity("#FFFFFF")).toBe(STATE_WASH);
    expect(stateFillOpacity(NBA_ARENAS.BOS.primaryColor)).toBe(STATE_FILL);
    expect(stateFillOpacity(NBA_ARENAS.SAS.primaryColor)).toBe(STATE_FILL);
  });

function game(away: string, home: string) {
  return {
    away: { team: { abbr: away, logoKey: away.toLowerCase() } },
    home: { team: { abbr: home, logoKey: home.toLowerCase() } },
  };
}

function sideOf(logo: { x: number; y: number; size: number }, line: { x1: number; y1: number; x2: number; y2: number }): number {
  const mx = (line.x1 + line.x2) / 2;
  const my = (line.y1 + line.y2) / 2;
  return (logo.x + logo.size / 2 - mx) * -(line.y2 - line.y1) + (logo.y + logo.size / 2 - my) * (line.x2 - line.x1);
}

describe("playing states", () => {
  const night = [game("BOS", "BKN"), game("TOR", "OKC"), game("DET", "IND"), game("HOU", "CHI"), game("LAC", "SAS"), game("NOP", "SAC")];

  it("paints both clubs in a game, and skips Toronto", () => {
    const codes = statePaints(night).map((paint) => paint.code);
    expect(codes).toEqual(["MA", "NY", "OK", "MI", "IN", "TX", "IL", "CA", "LA"]);
    expect(statePaints([game("DET", "IND")]).map((paint) => paint.code)).toEqual(["MI", "IN"]);
  });

  it("splits California between the Kings and the Clippers with a slanted line", () => {
    const california = statePaints(night).find((paint) => paint.code === "CA");
    const kingsPoint = projectArena("SAC")!;
    const clipsPoint = projectArena("LAC")!;
    expect(california?.bands.map((band) => band.abbr).sort()).toEqual(["LAC", "SAC"]);
    expect(california?.dividers).toHaveLength(1);
    const line = california!.dividers[0]!;
    const kings = california!.bands.find((band) => band.abbr === "SAC")!;
    const clips = california!.bands.find((band) => band.abbr === "LAC")!;
    expect(kings.logo.y + kings.logo.size / 2).toBeLessThan(clips.logo.y + clips.logo.size / 2);
    expect(sideOf(kings.logo, line) * sideOf(clips.logo, line)).toBeLessThan(0);
    expect((line.x1 + line.x2) / 2).toBeCloseTo((kingsPoint.x + clipsPoint.x) / 2, 0);
    expect((line.y1 + line.y2) / 2).toBeCloseTo((kingsPoint.y + clipsPoint.y) / 2, 0);
    const dx = line.x2 - line.x1;
    const dy = line.y2 - line.y1;
    expect(Math.abs(dx * dy) / (dx * dx + dy * dy)).toBeGreaterThan(0.02);
    expect(california?.bands.every((band) => band.clip)).toBe(true);
  });

  it("puts the Rockets on the east side of Texas and the Spurs on the west", () => {
    const texas = statePaints(night).find((paint) => paint.code === "TX")!;
    const houston = projectArena("HOU")!;
    const sanAntonio = projectArena("SAS")!;
    const rockets = texas.bands.find((band) => band.abbr === "HOU")!;
    const spurs = texas.bands.find((band) => band.abbr === "SAS")!;
    const line = texas.dividers[0]!;
    expect(rockets.logo.x).toBeGreaterThan(spurs.logo.x);
    expect(sideOf(rockets.logo, line) * sideOf(spurs.logo, line)).toBeLessThan(0);
    expect((line.x1 + line.x2) / 2).toBeCloseTo((houston.x + sanAntonio.x) / 2, 0);
    expect((line.y1 + line.y2) / 2).toBeCloseTo((houston.y + sanAntonio.y) / 2, 0);
    const texasShape = stateShapes.find((entry) => entry.code === "TX")!;
    expect(spurs.logo.size).toBeCloseTo(stateMarkBox(texasShape).size);
    expect(rockets.logo.size).toBeCloseTo(spurs.logo.size);
    expect(spurs.logo.size).toBeGreaterThan(64);
    const celtics = statePaints(night).find((paint) => paint.code === "MA")!;
    expect(celtics.dividers).toHaveLength(0);
    expect(celtics.bands[0]?.clip).toBeNull();
    expect(celtics.bands[0]?.logo.size).toBeCloseTo(stateMarkBox(stateShapes.find((entry) => entry.code === "MA")!).size);
    expect(statePaints(night).find((paint) => paint.code === "NY")?.bands[0]?.wash).toBe(true);
    const marked = statePaints(night).flatMap((paint) => paint.bands.map((band) => band.abbr));
    expect(marked).toContain("BOS");
    expect(marked).not.toContain("TOR");
  });

  it("gives the Pistons, Spurs, and Clippers a large crest", () => {
    for (const [abbr, code] of [
      ["DET", "MI"],
      ["SAS", "TX"],
      ["LAC", "CA"],
    ] as const) {
      const band = statePaints(night).find((paint) => paint.code === code)!.bands.find((entry) => entry.abbr === abbr)!;
      expect(band.logo.size).toBeGreaterThan(64);
      expect(band.logo.size).toBeLessThanOrEqual(STATE_MARK_MAX);
    }
  });
});

  it("keeps a small state's mark large enough to read, centered on the state", () => {
    const box = stateMarkBox({ x: 10, y: 20, width: 12, height: 40 });
    expect(box.size).toBe(STATE_MARK_MIN);
    expect(box.x).toBeCloseTo(10 + 6 - STATE_MARK_MIN / 2);
    expect(box.y).toBeCloseTo(20 + 20 - STATE_MARK_MIN / 2);
    expect(stateMarkBox({ x: 0, y: 0, width: 100, height: 80 }).size).toBeCloseTo(73.6);
  });
});
