import { describe, expect, it } from "vitest";
import {
  adjacentScoring,
  boxScore,
  gameCardFinal,
  isFinalHead,
  lastScoring,
  latestPlays,
  playsToHead,
  leadSeries,
  liveBoardScore,
  marginAt,
  namesMatch,
  blockOf,
  minutesAt,
  plusMinusAt,
  periodEndOrder,
  elapsedAt,
  periodLabel,
  periodLine,
  periodStarts,
  playerHasShots,
  playShotPoints,
  playShotResult,
  playerLine,
  playheadOrder,
  playsThrough,
  scoreAt,
  scoringRuns,
  shotPct,
  shotZones,
  shotsAt,
  stealOf,
  teamTotals,
  type LiveMinutesInput,
  type LivePlay,
} from "./mockupLive";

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
    team: "BOS",
    x: null,
    y: null,
    names: [],
    ...partial,
  };
}

const TAPE: LivePlay[] = [
  play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00" }),
  play({
    order: 2,
    text: "Jayson Tatum makes 2-foot dunk",
    shooting: true,
    scoring: true,
    scoreValue: 2,
    pointsAttempted: 2,
    awayScore: 2,
    names: ["Jayson Tatum"],
    x: 25,
    y: 5,
  }),
  play({
    order: 3,
    text: "Jaylen Brown makes 25-foot three point jumper (Jayson Tatum assists)",
    shooting: true,
    scoring: true,
    scoreValue: 3,
    pointsAttempted: 3,
    awayScore: 5,
    names: ["Jaylen Brown", "Jayson Tatum"],
    x: 5,
    y: 20,
  }),
  play({
    order: 4,
    text: "Jayson Tatum makes 1-foot dunk",
    shooting: true,
    scoring: true,
    scoreValue: 2,
    pointsAttempted: 2,
    awayScore: 7,
    names: ["Jayson Tatum"],
    x: 24,
    y: 4,
  }),
  play({
    order: 5,
    text: "Jaylen Brown makes 3-foot layup",
    shooting: true,
    scoring: true,
    scoreValue: 2,
    pointsAttempted: 2,
    awayScore: 9,
    names: ["Jaylen Brown"],
    x: 26,
    y: 6,
  }),
  play({ order: 6, text: "End of the 1st Quarter", type: "End Period", awayScore: 9, homeScore: 0, clock: "0.0" }),
  play({
    order: 7,
    text: "Trae Young makes 12-foot jumper",
    team: "ATL",
    shooting: true,
    scoring: true,
    scoreValue: 2,
    pointsAttempted: 2,
    period: 2,
    awayScore: 9,
    homeScore: 2,
    names: ["Trae Young"],
    x: 30,
    y: 12,
  }),
  play({
    order: 8,
    text: "Trae Young misses 18-foot jumper",
    team: "ATL",
    shooting: true,
    scoreValue: 0,
    pointsAttempted: 2,
    period: 2,
    awayScore: 9,
    homeScore: 2,
    names: ["Trae Young"],
    x: 32,
    y: 14,
  }),
  play({
    order: 9,
    text: "Jayson Tatum defensive rebound",
    type: "Defensive Rebound",
    period: 2,
    awayScore: 9,
    homeScore: 2,
    names: ["Jayson Tatum"],
  }),
  play({
    order: 10,
    text: "Trae Young lost ball turnover",
    type: "Lost Ball Turnover",
    team: "ATL",
    period: 2,
    awayScore: 9,
    homeScore: 2,
    names: ["Trae Young"],
  }),
  play({
    order: 11,
    text: "Jayson Tatum makes free throw 1 of 1",
    type: "Free Throw - 1 of 1",
    shooting: true,
    scoring: true,
    scoreValue: 1,
    pointsAttempted: 1,
    period: 2,
    awayScore: 10,
    homeScore: 2,
    names: ["Jayson Tatum"],
  }),
];

describe("playhead", () => {
  it("opens on the last play and slices through the named order", () => {
    expect(playheadOrder(TAPE, null)).toBe(11);
    expect(playheadOrder(TAPE, 4)).toBe(4);
    expect(playheadOrder(TAPE, 99)).toBe(11);
    expect(playsThrough(TAPE, 4).map((row) => row.order)).toEqual([1, 2, 3, 4]);
    expect(isFinalHead(TAPE, null)).toBe(true);
    expect(isFinalHead(TAPE, 4)).toBe(false);
    expect(gameCardFinal("final", TAPE, null)).toBe(true);
    expect(gameCardFinal(undefined, TAPE, null)).toBe(true);
    expect(gameCardFinal("final", TAPE, 4)).toBe(false);
    expect(gameCardFinal("live", TAPE, null)).toBe(false);
  });

  it("reads the score on that play and leaves a missing side blank", () => {
    expect(scoreAt(TAPE, 4)).toEqual({ away: 7, home: 0 });
    expect(scoreAt([play({ order: 1, text: "Tip", awayScore: null, homeScore: null })], null)).toEqual({ away: null, home: null });
  });
});

describe("periodLine", () => {
  it("fills a reached period and leaves a later one blank", () => {
    const first = periodLine(TAPE, 4);
    expect(first.find((row) => row.period === 1)).toMatchObject({ away: 7, home: 0 });
    expect(first.find((row) => row.period === 2)).toMatchObject({ away: null, home: null });
    const later = periodLine(TAPE, 11);
    expect(later.find((row) => row.period === 1)).toMatchObject({ away: 9, home: 0 });
    expect(later.find((row) => row.period === 2)).toMatchObject({ away: 1, home: 2 });
  });

  it("labels college halves and uses 20-minute periods", () => {
    expect(periodLabel(1, "halves")).toBe("H1");
    expect(periodLabel(2, "halves")).toBe("H2");
    expect(periodLabel(3, "halves")).toBe("OT");
    const half = play({ order: 1, text: "Tip", period: 2, clock: "20:00" });
    expect(elapsedAt(half, "halves")).toBe(20 * 60);
    expect(periodLine([half], 1, "halves").map((row) => row.label)).toEqual(["H1", "H2"]);
  });

  it("marks each period that has begun", () => {
    expect(periodStarts("quarters", 0).map((row) => row.label)).toEqual(["Q1"]);
    expect(periodStarts("quarters", 12 * 60).map((row) => row.label)).toEqual(["Q1", "Q2"]);
    expect(periodStarts("quarters", 48 * 60 + 10).map((row) => row.label)).toEqual(["Q1", "Q2", "Q3", "Q4", "OT"]);
    expect(periodStarts("halves", 20 * 60).map((row) => row.label)).toEqual(["H1", "H2"]);
  });
});

describe("scoringRuns", () => {
  it("keeps an unanswered run of 8 and drops a shorter one", () => {
    expect(scoringRuns(TAPE, 4)).toEqual([]);
    expect(scoringRuns(TAPE, 5)).toEqual([{ team: "BOS", points: 9, label: "9-0", period: 1, startOrder: 2, endOrder: 5 }]);
    expect(scoringRuns(TAPE, 11)[0]?.endOrder).toBe(5);
  });
});

describe("shotsAt", () => {
  it("keeps field goals with a spot and marks the current play", () => {
    const shots = shotsAt(TAPE, 3);
    expect(shots).toHaveLength(2);
    expect(shots[1]).toMatchObject({ order: 3, made: true, current: true });
    expect(shotsAt(TAPE, 11).some((shot) => shot.order === 11)).toBe(false);
    expect(shotsAt(TAPE, 8).find((shot) => shot.order === 8)?.made).toBe(false);
  });
});

describe("teamTotals and boxScore", () => {
  it("counts the tape up to the playhead", () => {
    const totals = teamTotals(TAPE, 5, "BOS", "ATL");
    expect(totals.away).toMatchObject({ pts: 9, fgm: 4, fga: 4, fg3m: 1, fg3a: 1 });
    const box = boxScore(TAPE, 11);
    expect(box.find((row) => row.name === "Jayson Tatum")).toMatchObject({ pts: 5, reb: 1, ast: 1, min: null });
    expect(box.find((row) => row.name === "Trae Young")).toMatchObject({ pts: 2, tov: 1, fga: 2, fgm: 1 });
  });

  it("puts a player on the club of the first play he leads, not a jump ball that names him second", () => {
    const tape = [
      play({ order: 1, text: "Onyeka Okongwu vs. Neemias Queta", type: "Jumpball", team: "ATL", names: ["Onyeka Okongwu", "Neemias Queta"] }),
      play({ order: 2, text: "Neemias Queta defensive rebound", type: "Defensive Rebound", team: "BOS", names: ["Neemias Queta"] }),
    ];
    const box = boxScore(tape, null);
    expect(box.find((row) => row.name === "Neemias Queta")?.team).toBe("BOS");
    expect(box.find((row) => row.name === "Onyeka Okongwu")?.team).toBe("ATL");
  });

  it("leaves every total blank when the tape is empty", () => {
    expect(teamTotals([], null, "BOS", "ATL").away.pts).toBeNull();
    expect(boxScore([], null)).toEqual([]);
  });

  it("splits rebounds, and counts a team rebound with no player", () => {
    const tape = [
      play({ order: 1, text: "Jayson Tatum offensive rebound", type: "Offensive Rebound", names: ["Jayson Tatum"] }),
      play({ order: 2, text: "Celtics defensive team rebound", type: "Defensive Rebound", names: [] }),
      play({ order: 3, text: "Trae Young defensive rebound", type: "Defensive Rebound", team: "ATL", names: ["Trae Young"] }),
    ];
    const totals = teamTotals(tape, null, "BOS", "ATL");
    expect(totals.away).toMatchObject({ reb: 2, oreb: 1, dreb: 1 });
    expect(totals.home).toMatchObject({ reb: 1, oreb: 0, dreb: 1 });
  });

  it("credits an NBA steal and block to the other club, and a foul to the club on the play", () => {
    const tape = [
      play({
        order: 1,
        text: "Jayson Tatum lost ball turnover (Kingston Flemings steals)",
        type: "Lost Ball Turnover",
        team: "BOS",
        names: ["Jayson Tatum", "Kingston Flemings"],
      }),
      play({
        order: 2,
        text: "Neemias Queta blocks Aaron Wiggins 's 2-foot driving layup",
        type: "Driving Layup Shot",
        team: "ATL",
        shooting: true,
        names: ["Aaron Wiggins", "Neemias Queta"],
      }),
      play({ order: 3, text: "Jordan Walsh shooting foul", type: "Shooting Foul", team: "BOS", names: ["Jordan Walsh"] }),
    ];
    expect(stealOf(tape[0]!, "BOS", "ATL")).toEqual({ name: "Kingston Flemings", team: "ATL" });
    expect(blockOf(tape[1]!, "BOS", "ATL")).toEqual({ name: "Neemias Queta", team: "BOS" });
    const totals = teamTotals(tape, null, "BOS", "ATL");
    expect(totals.away).toMatchObject({ stl: 0, blk: 1, pf: 1, tov: 1 });
    expect(totals.home).toMatchObject({ stl: 1, blk: 0, pf: 0, fga: 1, fgm: 0 });
    const box = boxScore(tape, null);
    expect(box.find((row) => row.name === "Kingston Flemings")).toMatchObject({ stl: 1, blk: 0 });
    expect(box.find((row) => row.name === "Neemias Queta")).toMatchObject({ stl: 0, blk: 1 });
  });

  it("credits a college steal and block to the named player's club", () => {
    const tape = [
      play({ order: 1, text: "Tomislav Ivisic Steal.", type: "Steal", team: "ILL", names: ["Tomislav Ivisic"] }),
      play({ order: 2, text: "Tomislav Ivisic Block.", type: "Block Shot", team: "ILL", names: ["Tomislav Ivisic"] }),
      play({ order: 3, text: "Foul on Dasonte Bowen.", type: "PersonalFoul", team: "PSU", names: ["Dasonte Bowen"] }),
    ];
    expect(stealOf(tape[0]!, "PSU", "ILL")).toEqual({ name: "Tomislav Ivisic", team: "ILL" });
    expect(blockOf(tape[1]!, "PSU", "ILL")).toEqual({ name: "Tomislav Ivisic", team: "ILL" });
    const totals = teamTotals(tape, null, "PSU", "ILL");
    expect(totals.home).toMatchObject({ stl: 1, blk: 1, pf: 0 });
    expect(totals.away).toMatchObject({ stl: 0, blk: 0, pf: 1 });
    expect(boxScore(tape, null).find((row) => row.name === "Tomislav Ivisic")).toMatchObject({ stl: 1, blk: 1 });
  });

  it("counts a college free throw as a free throw, made or missed", () => {
    const tape = [
      play({
        order: 1,
        text: "Lincoln Williams misses free throw 1 of 2",
        type: "MadeFreeThrow",
        team: "TEX",
        shooting: true,
        scoring: false,
        scoreValue: 1,
        pointsAttempted: 1,
        names: ["Lincoln Williams"],
      }),
      play({
        order: 2,
        text: "Lincoln Williams makes free throw 2 of 2",
        type: "MadeFreeThrow",
        team: "TEX",
        shooting: true,
        scoring: true,
        scoreValue: 1,
        pointsAttempted: 1,
        awayScore: 0,
        homeScore: 1,
        names: ["Lincoln Williams"],
      }),
    ];
    const totals = teamTotals(tape, null, "MEM", "TEX");
    expect(totals.home).toMatchObject({ ftm: 1, fta: 2, fgm: 0, fga: 0 });
    expect(shotPct(totals.home.ftm, totals.home.fta)).toBe(0.5);
    expect(boxScore(tape, null).find((row) => row.name === "Lincoln Williams")).toMatchObject({ ftm: 1, fta: 2, fga: 0 });
  });

  it("leaves a shooting percentage blank when there were no attempts", () => {
    expect(shotPct(0, 0)).toBeNull();
    expect(shotPct(null, 4)).toBeNull();
    expect(shotPct(2, 4)).toBe(0.5);
    const totals = teamTotals(TAPE, 5, "BOS", "ATL");
    expect(shotPct(totals.away.fgm, totals.away.fga)).toBe(1);
    expect(shotPct(totals.home.ftm, totals.home.fta)).toBeNull();
  });
});

describe("boxScore", () => {
  it("keeps points apart when two players share a last name", () => {
    const tape = [
      play({
        order: 1,
        text: "Duncan Robinson makes 26-foot three",
        shooting: true,
        scoring: true,
        scoreValue: 3,
        pointsAttempted: 3,
        team: "DET",
        names: ["Duncan Robinson"],
      }),
      play({
        order: 2,
        text: "Mitchell Robinson makes dunk",
        shooting: true,
        scoring: true,
        scoreValue: 2,
        pointsAttempted: 2,
        team: "BOS",
        names: ["Mitchell Robinson"],
      }),
    ];
    const box = boxScore(tape, null);
    expect(box.find((row) => row.name === "Duncan Robinson")?.pts).toBe(3);
    expect(box.find((row) => row.name === "Mitchell Robinson")?.pts).toBe(2);
  });
});

describe("namesMatch", () => {
  it("matches accents, a longer feed name, and a nickname with the same last name", () => {
    expect(namesMatch("Hugo Gonzalez", "Hugo González")).toBe(true);
    expect(namesMatch("David Jones", "David Jones Garcia")).toBe(true);
    expect(namesMatch("Ace Bailey", "Airious Bailey")).toBe(true);
    expect(namesMatch("Jayson Tatum", "Jaylen Brown")).toBe(false);
  });
});

describe("liveBoardScore", () => {
  it("keeps the later of the tape and the scoreboard, and leaves a missing score missing", () => {
    expect(liveBoardScore({ away: 32, home: 44 }, { away: 29, home: 44 })).toEqual({ away: 32, home: 44 });
    expect(liveBoardScore({ away: 29, home: 41 }, { away: 29, home: 44 })).toEqual({ away: 29, home: 44 });
    expect(liveBoardScore({ away: null, home: null }, { away: 29, home: 44 })).toEqual({ away: 29, home: 44 });
    expect(liveBoardScore({ away: 32, home: 44 }, { away: null, home: null })).toEqual({ away: 32, home: 44 });
    expect(liveBoardScore({ away: null, home: null }, null)).toEqual({ away: null, home: null });
  });
});

describe("leadSeries and marginAt", () => {
  it("records the margin after each scoring play and names the leader", () => {
    const series = leadSeries(TAPE, 4);
    expect(series.map((point) => point.margin)).toEqual([0, 2, 5, 7]);
    expect(marginAt(TAPE, 4, "BOS", "ATL")).toEqual({ value: 7, label: "BOS by 7", leader: "away" });
    expect(marginAt(TAPE, 11, "BOS", "ATL")).toEqual({ value: 8, label: "BOS by 8", leader: "away" });
    expect(marginAt([play({ order: 1, text: "Tip", awayScore: 4, homeScore: 4 })], null, "BOS", "ATL")).toEqual({
      value: 0,
      label: "Tied",
      leader: null,
    });
  });

  it("leaves the margin blank when a score is missing", () => {
    expect(marginAt([play({ order: 1, text: "Tip", awayScore: null, homeScore: null })], null, "BOS", "ATL")).toEqual({
      value: null,
      label: "—",
      leader: null,
    });
  });
});

describe("playerLine", () => {
  it("returns the named player's line and leaves an absent player null", () => {
    expect(playerLine(TAPE, 11, "Jayson Tatum")).toMatchObject({ pts: 5, reb: 1, ast: 1, min: null });
    expect(playerLine(TAPE, 11, "Luka Doncic")).toBeNull();
    expect(playerLine(TAPE, 2, "Jaylen Brown")).toBeNull();
  });
});

describe("lastScoring and adjacentScoring", () => {
  it("lists the last scoring plays newest first and finds the neighbours", () => {
    expect(lastScoring(TAPE, 11, 2).map((play) => play.order)).toEqual([11, 7]);
    expect(adjacentScoring(TAPE, 4)).toEqual({ prev: 3, next: 5 });
    expect(adjacentScoring(TAPE, 11)).toEqual({ prev: 7, next: null });
    expect(adjacentScoring(TAPE, 2)).toEqual({ prev: null, next: 3 });
  });
});

describe("latestPlays", () => {
  it("lists the last plays of every kind, newest first", () => {
    expect(latestPlays(TAPE, 11).map((play) => play.order)).toEqual([11, 10, 9, 8, 7]);
    expect(latestPlays(TAPE, 4, 3).map((play) => play.order)).toEqual([4, 3, 2]);
    expect(latestPlays(TAPE, 2).map((play) => play.order)).toEqual([2, 1]);
  });
});

describe("playsToHead", () => {
  it("lists every play up to the playhead, newest first, and none after it", () => {
    expect(playsToHead(TAPE, 4).map((play) => play.order)).toEqual([4, 3, 2, 1]);
    expect(playsToHead(TAPE, 11).map((play) => play.order)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(playsToHead(TAPE, 1).map((play) => play.order)).toEqual([1]);
    expect(playsToHead([], null)).toEqual([]);
  });
});

describe("shot filters and zones", () => {
  it("keeps the selected player's shots, or only the makes", () => {
    expect(shotsAt(TAPE, 11, "him", "Jayson Tatum").map((shot) => shot.order)).toEqual([2, 4]);
    expect(playerHasShots(TAPE, 11, "Jayson Tatum")).toBe(true);
    expect(playerHasShots(TAPE, 11, "Luka Doncic")).toBe(false);
    expect(shotsAt(TAPE, 11, "both", "", null, "makes").every((shot) => shot.made)).toBe(true);
    expect(shotsAt(TAPE, 11, "both", "", null, "makes").some((shot) => shot.order === 8)).toBe(false);
    expect(shotsAt(TAPE, 11, "both", "", null, "misses").every((shot) => !shot.made)).toBe(true);
    expect(shotsAt(TAPE, 11, "both", "", null, "misses").map((shot) => shot.order)).toEqual([8]);
  });

  it("keeps one club's shots when the view names that club", () => {
    const clubs = { away: "BOS", home: "ATL" };
    expect(shotsAt(TAPE, 11, "away", "", clubs).every((shot) => shot.team === "BOS")).toBe(true);
    expect(shotsAt(TAPE, 11, "home", "", clubs).map((shot) => shot.order)).toEqual([7, 8]);
    expect(shotsAt(TAPE, 11, "away", "", clubs).some((shot) => shot.order === 7)).toBe(false);
    expect(shotsAt(TAPE, 11, "home", "", clubs, "makes").map((shot) => shot.order)).toEqual([7]);
  });

  it("names a make, a miss, the points on a make, and a play that is not a shot", () => {
    expect(playShotResult(TAPE[1]!)).toBe("make");
    expect(playShotPoints(TAPE[1]!)).toBe(2);
    expect(playShotPoints(TAPE[2]!)).toBe(3);
    expect(playShotPoints(TAPE[10]!)).toBe(1);
    expect(playShotResult(TAPE[7]!)).toBe("miss");
    expect(playShotPoints(TAPE[7]!)).toBeNull();
    expect(playShotResult(TAPE[0]!)).toBeNull();
    expect(playShotPoints(TAPE[0]!)).toBeNull();
  });

  it("counts paint, mid-range, and threes from the spots on the chart", () => {
    const zones = shotZones(shotsAt(TAPE, 11));
    expect(zones.paint.attempted).toBeGreaterThan(0);
    expect(zones.three).toEqual({ made: 1, attempted: 1 });
    expect(zones.paint.made + zones.mid.made + zones.three.made).toBe(shotsAt(TAPE, 11).filter((shot) => shot.made).length);
  });
});

describe("periodEndOrder", () => {
  it("returns the last play of a reached period and leaves a later one blank", () => {
    expect(periodEndOrder(TAPE, 1, 4)).toBe(4);
    expect(periodEndOrder(TAPE, 1, 11)).toBe(6);
    expect(periodEndOrder(TAPE, 2, 4)).toBeNull();
    expect(periodEndOrder(TAPE, 2, 11)).toBe(11);
  });
});

const NBA_STARTERS: LiveMinutesInput = {
  away: "BOS",
  home: "ATL",
  rosters: {
    away: [
      { name: "Jayson Tatum", starter: true },
      { name: "Neemias Queta", starter: true },
    ],
    home: [{ name: "Trae Young", starter: true }],
  },
};

describe("minutesAt", () => {
  it("grows a starter's minutes with the clock", () => {
    const tape = [
      play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00" }),
      play({ order: 2, text: "Jayson Tatum makes dunk", clock: "11:00", names: ["Jayson Tatum"] }),
      play({ order: 3, text: "Jayson Tatum makes dunk", clock: "10:00", names: ["Jayson Tatum"] }),
    ];
    expect(minutesAt(tape, 2, NBA_STARTERS).get("jayson tatum")).toBe(1);
    expect(minutesAt(tape, 3, NBA_STARTERS).get("jayson tatum")).toBe(2);
    expect(boxScore(tape, 3, NBA_STARTERS).find((row) => row.name === "Jayson Tatum")?.min).toBe(2);
  });

  it("stops one player and starts the other on an NBA substitution", () => {
    const tape = [
      play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00" }),
      play({ order: 2, text: "Jayson Tatum makes dunk", clock: "11:00", names: ["Jayson Tatum"] }),
      play({
        order: 3,
        text: "Mitchell Robinson enters the game for Neemias Queta",
        type: "Substitution",
        clock: "10:00",
        names: ["Mitchell Robinson", "Neemias Queta"],
      }),
      play({ order: 4, text: "Jayson Tatum makes dunk", clock: "9:00", names: ["Jayson Tatum"] }),
    ];
    const counted = minutesAt(tape, 4, NBA_STARTERS);
    expect(counted.get("neemias queta")).toBe(2);
    expect(counted.get("mitchell robinson")).toBe(1);
    expect(counted.get("jayson tatum")).toBe(3);
    const box = boxScore(tape, 4, NBA_STARTERS);
    expect(box.find((row) => row.name === "Neemias Queta")?.min).toBe(2);
    expect(box.find((row) => row.name === "Mitchell Robinson")?.min).toBe(1);
  });

  it("adds nothing for a play with no clock", () => {
    const tape = [
      play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00" }),
      play({ order: 2, text: "Jayson Tatum makes dunk", clock: "11:00", names: ["Jayson Tatum"] }),
      play({ order: 3, text: "Timeout", type: "Full Timeout", clock: null }),
      play({ order: 4, text: "Jayson Tatum makes dunk", clock: "11:00", names: ["Jayson Tatum"] }),
    ];
    expect(minutesAt(tape, 3, NBA_STARTERS).get("jayson tatum")).toBe(1);
    expect(minutesAt(tape, 4, NBA_STARTERS).get("jayson tatum")).toBe(1);
  });

  it("leaves every minute blank when no starters were saved", () => {
    expect(minutesAt(TAPE, 11, { ...NBA_STARTERS, rosters: null }).size).toBe(0);
    expect(boxScore(TAPE, 11, { ...NBA_STARTERS, rosters: null }).every((row) => row.min === null)).toBe(true);
    expect(playerLine(TAPE, 11, "Jayson Tatum", { ...NBA_STARTERS, rosters: null })?.min).toBeNull();
  });

  it("treats a saved starter and the tape's shorter name as the same player", () => {
    const input: LiveMinutesInput = {
      ...NBA_STARTERS,
      rosters: {
        away: [{ name: "Airious Bailey", starter: true }],
        home: [{ name: "Trae Young", starter: true }],
      },
    };
    const tape = [
      play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00" }),
      play({
        order: 2,
        text: "Josh Okogie enters the game for Ace Bailey",
        type: "Substitution",
        clock: "4:36",
        names: ["Josh Okogie", "Ace Bailey"],
      }),
    ];
    const counted = minutesAt(tape, 2, input);
    expect(counted.get("airious bailey")).toBe(7.4);
    expect(counted.get("josh okogie")).toBe(0);
  });

  it("pairs a college out with the next in for the same club at the same clock", () => {
    const college: LiveMinutesInput = {
      away: "PSU",
      home: "ILL",
      kind: "halves",
      rosters: {
        away: [{ name: "Josh Reed", starter: true }],
        home: [{ name: "Tomislav Ivisic", starter: true }],
      },
    };
    const tape = [
      play({ order: 1, text: "Start game", type: "Jumpball", clock: "20:00", team: null }),
      play({ order: 2, text: "Josh Reed subbing out for Penn State", type: "Substitution", clock: "17:35", team: "PSU", names: ["Josh Reed"] }),
      play({ order: 3, text: "Thomas Allard subbing in for Penn State", type: "Substitution", clock: "17:35", team: "PSU", names: ["Thomas Allard"] }),
      play({ order: 4, text: "Tomislav Ivisic JumpShot", clock: "16:35", team: "ILL", names: ["Tomislav Ivisic"] }),
    ];
    const counted = minutesAt(tape, 4, college);
    expect(counted.get("josh reed")).toBe(2.4);
    expect(counted.get("thomas allard")).toBe(1);
    expect(counted.get("tomislav ivisic")).toBe(3.4);
  });
});

describe("plusMinusAt", () => {
  const tape = [
    play({ order: 1, text: "Tip", type: "Jumpball", clock: "12:00", team: null }),
    play({ order: 2, text: "Jayson Tatum makes dunk", clock: "11:00", team: "BOS", scoring: true, scoreValue: 2, names: ["Jayson Tatum"] }),
    play({
      order: 3,
      text: "Mitchell Robinson enters the game for Neemias Queta",
      type: "Substitution",
      clock: "10:00",
      team: "BOS",
      names: ["Mitchell Robinson", "Neemias Queta"],
    }),
    play({ order: 4, text: "Trae Young makes layup", clock: "9:00", team: "ATL", scoring: true, scoreValue: 2, names: ["Trae Young"] }),
  ];

  it("credits a starter who was on for a made basket, and a sub only after he comes in", () => {
    const margin = plusMinusAt(tape, 4, NBA_STARTERS);
    expect(margin.get("jayson tatum")).toBe(0);
    expect(margin.get("neemias queta")).toBe(2);
    expect(margin.get("mitchell robinson")).toBe(-2);
    expect(margin.get("trae young")).toBe(0);
    expect(boxScore(tape, 4, NBA_STARTERS).find((row) => row.name === "Neemias Queta")?.plusMinus).toBe(2);
  });

  it("leaves every plus-minus blank when no starters were saved", () => {
    expect(plusMinusAt(tape, 4, { ...NBA_STARTERS, rosters: null }).size).toBe(0);
    expect(boxScore(tape, 4, { ...NBA_STARTERS, rosters: null }).every((row) => row.plusMinus === null)).toBe(true);
  });
});
