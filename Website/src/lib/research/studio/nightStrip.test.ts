import { describe, expect, it } from "vitest";
import type { Game, GameStatus, Team } from "@/data/types";
import { nightGames } from "./mockupNight";
import { neighborNightGame, nightPinKey, phoneNightOrder, pinsForNight, splitNightStrip, toggleNightPin } from "./nightStrip";

function team(id: string): Team {
  return { id, leagueId: "nba", abbr: id.toUpperCase(), city: id, nickname: id, fullName: id, color: "#000000", logoKey: id, venue: null };
}

function game(id: string, startsAt: string, status: GameStatus = "scheduled", scores: [number, number] | null = null): Game {
  const [away, home] = id.split("-") as [string, string];
  return {
    id,
    leagueId: "nba",
    date: "2026-12-25",
    startsAt,
    status,
    network: "",
    venue: { name: "", city: "" },
    away: { team: team(away), record: { wins: 0, losses: 0 }, score: scores?.[0] ?? null },
    home: { team: team(home), record: { wins: 0, losses: 0 }, score: scores?.[1] ?? null },
    markets: null,
  };
}

const night = nightGames("2026-12-25", [
  game("sas-nyk", "2026-12-25T17:00:00.000Z", "final", [93, 91]),
  game("mia-bos", "2026-12-25T19:30:00.000Z", "live", [41, 0]),
  game("phi-lal", "2026-12-25T22:00:00.000Z"),
  game("okc-min", "2026-12-26T01:00:00.000Z"),
  game("den-gsw", "2026-12-26T03:30:00.000Z"),
  game("chi-orl", "2026-12-26T00:00:00.000Z"),
  game("atl-bkn", "2026-12-26T00:30:00.000Z"),
]);

describe("splitNightStrip", () => {
  it("fills the left five with live games, then the opened game, then the rest of the night", () => {
    const split = splitNightStrip(night, [], "phi-lal");
    expect(split.fromPins).toBe(false);
    expect(split.left.map((entry) => entry.id)).toEqual(["mia-bos", "phi-lal", "sas-nyk", "chi-orl", "atl-bkn"]);
    expect(split.right.map((entry) => entry.id)).toEqual(["okc-min", "den-gsw"]);
  });

  it("puts pinned games on the left and every other game on the right, including the opened game", () => {
    const split = splitNightStrip(night, ["den-gsw", "okc-min"], "mia-bos");
    expect(split.fromPins).toBe(true);
    expect(split.left.map((entry) => entry.id)).toEqual(["den-gsw", "okc-min"]);
    expect(split.right.map((entry) => entry.id)).toEqual(["sas-nyk", "mia-bos", "phi-lal", "chi-orl", "atl-bkn"]);
  });

  it("ignores a pin whose game is not on this night", () => {
    const split = splitNightStrip(night, ["nop-mem", "mia-bos"], "mia-bos");
    expect(split.left.map((entry) => entry.id)).toEqual(["mia-bos"]);
    expect(split.right.some((entry) => entry.id === "mia-bos")).toBe(false);
  });

  it("keeps a live score, including 0, and leaves a scheduled score blank", () => {
    const split = splitNightStrip(night, [], "mia-bos");
    const live = split.left.find((entry) => entry.id === "mia-bos");
    const scheduled = [...split.left, ...split.right].find((entry) => entry.id === "phi-lal");
    expect(live?.away.score).toBe(41);
    expect(live?.home.score).toBe(0);
    expect(scheduled?.away.score).toBeNull();
    expect(scheduled?.home.score).toBeNull();
  });
});

describe("phoneNightOrder", () => {
  it("puts pinned games first, then the rest of the night", () => {
    expect(phoneNightOrder(night, ["den-gsw", "mia-bos"]).map((entry) => entry.id)).toEqual([
      "den-gsw",
      "mia-bos",
      "sas-nyk",
      "phi-lal",
      "chi-orl",
      "atl-bkn",
      "okc-min",
    ]);
  });

  it("keeps tip order when nothing is pinned", () => {
    expect(phoneNightOrder(night, []).map((entry) => entry.id)).toEqual(night.map((entry) => entry.id));
  });
});

describe("toggleNightPin", () => {
  it("pins by league, date and game, and stops at five on that night", () => {
    let pins: string[] = [];
    for (const id of ["mia-bos", "sas-nyk", "phi-lal", "okc-min", "den-gsw"]) pins = toggleNightPin(pins, "nba", "2026-12-25", id);
    expect(pinsForNight(pins, "nba", "2026-12-25")).toEqual(["mia-bos", "sas-nyk", "phi-lal", "okc-min", "den-gsw"]);
    pins = toggleNightPin(pins, "nba", "2026-12-25", "chi-orl");
    expect(pinsForNight(pins, "nba", "2026-12-25")).toHaveLength(5);
    pins = toggleNightPin(pins, "nba", "2026-12-26", "mia-bos");
    expect(pins).toContain(nightPinKey("nba", "2026-12-26", "mia-bos"));
    pins = toggleNightPin(pins, "nba", "2026-12-25", "mia-bos");
    expect(pinsForNight(pins, "nba", "2026-12-25")).toEqual(["sas-nyk", "phi-lal", "okc-min", "den-gsw"]);
  });
});

describe("neighborNightGame", () => {
  it("walks the night and wraps at either end", () => {
    expect(neighborNightGame(night, "sas-nyk", -1)?.id).toBe("den-gsw");
    expect(neighborNightGame(night, "sas-nyk", 1)?.id).toBe("mia-bos");
    expect(neighborNightGame(night, "den-gsw", 1)?.id).toBe("sas-nyk");
  });
});
