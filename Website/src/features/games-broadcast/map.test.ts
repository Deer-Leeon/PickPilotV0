import { describe, expect, it } from "vitest";
import { geoAlbersUsa } from "d3-geo";
import { buildFlightArcPath, flightArrow, flightLine, getFlightDistanceMiles, getTimezoneDeltaLabel, NBA_ARENAS } from "./nba-arenas";
import { formatTravelShift } from "./flightTip";
import { BUFFALO, MAP_VIEW, labelNudge, placedArena, projectArena, stateOutlines } from "./map";

describe("flight geometry", () => {
  it("measures the Lakers' trip to Memphis at about 1,600 miles and a two-hour shift", () => {
    const miles = getFlightDistanceMiles("LAL", "MEM");
    expect(miles).toBeGreaterThan(1500);
    expect(miles).toBeLessThan(1700);
    expect(getTimezoneDeltaLabel("LAL", "MEM", new Date("2026-11-14T03:00:00Z"))).toBe("+2h TZ");
    expect(formatTravelShift("+2h TZ")).toBe("2h ahead");
    expect(formatTravelShift("-2h TZ")).toBe("2h back");
    expect(formatTravelShift("-1h TZ")).toBe("1h back");
    expect(formatTravelShift("Same TZ")).toBe("Same zone");
  });

  it("bows the flight upward as a quadratic curve", () => {
    expect(buildFlightArcPath([0, 10], [100, 10])).toBe("M 0.0 10.0 Q 50.0 -8.0 100.0 10.0");
    expect(buildFlightArcPath([0, 10], [20, 10])).toBe("M 0.0 10.0 Q 10.0 6.4 20.0 10.0");
  });

  it("aims a short arrow along the trip, including a short hop", () => {
    const east = flightArrow([0, 10], [100, 10]);
    const hop = flightArrow([0, 10], [20, 10]);
    const west = flightArrow([100, 10], [0, 10]);
    expect(Math.abs(east.degrees)).toBeLessThan(25);
    expect(Math.abs(hop.degrees)).toBeLessThan(25);
    expect(Math.cos((west.degrees * Math.PI) / 180)).toBeLessThan(-0.7);
    const line = flightLine([0, 10], [100, 10]);
    expect(line.path.endsWith(`${line.arrow.x.toFixed(1)} ${line.arrow.y.toFixed(1)}`));
    const clear = Math.hypot(100 - line.arrow.x, 10 - line.arrow.y);
    expect(clear).toBeGreaterThan(15);
    expect(clear).toBeLessThan(18);
  });

  it("draws Toronto at Buffalo when the US projection drops it", () => {
    const project = (coords: [number, number]) => (coords[1] > 43 ? null : coords);
    expect(placedArena("TOR", project)).toEqual(BUFFALO);
    expect(placedArena("BOS", project)).toEqual(NBA_ARENAS.BOS.coords);
    expect(projectArena("TOR")).not.toBeNull();
    expect(geoAlbersUsa()(BUFFALO)).not.toBeNull();
    expect(stateOutlines.length).toBeGreaterThan(50);
    expect(projectArena("MIA")?.y).toBeLessThan(MAP_VIEW.height - 120);
    expect(labelNudge("BOS")).toEqual({ dx: 14, dy: -18, anchor: "start" });
    expect(labelNudge("NYK").anchor).toBe("end");
  });
});
