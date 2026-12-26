import { describe, expect, it } from "vitest";
import { liveHeader } from "./liveHeader";
import type { LivePlay, MockupLive } from "./mockupLive";

function play(partial: Partial<LivePlay> & Pick<LivePlay, "order" | "text">): LivePlay {
  return {
    type: "Jump Shot",
    homeScore: 0,
    awayScore: 0,
    period: 1,
    clock: "12:00",
    scoring: false,
    shooting: false,
    scoreValue: 0,
    pointsAttempted: null,
    team: "PHI",
    x: null,
    y: null,
    names: [],
    ...partial,
  };
}

const TAPE: LivePlay[] = [
  play({ order: 1, text: "Jump ball", type: "Jumpball", clock: "12:00" }),
  play({ order: 2, text: "Maxey makes 2", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 0, clock: "11:40" }),
  play({ order: 3, text: "James makes 2", team: "LAL", scoring: true, shooting: true, scoreValue: 2, awayScore: 2, homeScore: 2, clock: "11:18" }),
];

function club(id: string, color: string) {
  return { id, leagueId: "nba" as const, abbr: id.toUpperCase(), city: id, nickname: id, fullName: id, color, logoKey: id, venue: null };
}

function row(partial: Partial<MockupLive> = {}): MockupLive {
  return {
    playerId: "",
    playerName: "",
    teamAbbr: "PHI",
    game: {
      date: "2026-12-25",
      away: club("phi", "#006BB6"),
      home: club("lal", "#FDB927"),
    },
    status: "live",
    plays: TAPE,
    missing: null,
    periods: "quarters",
    spotsSaved: false,
    rosters: null,
    headshots: [],
    ...partial,
  };
}

describe("liveHeader", () => {
  it("reads the playhead clock and who has the ball", () => {
    expect(liveHeader(row(), null)).toMatchObject({ clock: "11:18", period: 1, kind: "quarters", possession: "away" });
    expect(liveHeader(row(), 2)).toMatchObject({ clock: "11:40", period: 1, possession: "home" });
  });

  it("still names who has the ball on a finished tape", () => {
    expect(liveHeader(row({ status: "final" }), null)?.possession).toBe("away");
  });

  it("moves possession with a live scoreboard that is ahead of the tape", () => {
    expect(liveHeader(row({ score: { away: 2, home: 3 } }), null)?.possession).toBe("home");
  });

  it("stays empty when the tape has no plays", () => {
    expect(liveHeader(row({ plays: null, missing: "no-plays" }), null)).toBeNull();
    expect(liveHeader(null, null)).toBeNull();
  });
});
