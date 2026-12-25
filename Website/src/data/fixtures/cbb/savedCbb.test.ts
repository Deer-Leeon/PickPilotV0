import { describe, expect, it } from "vitest";
import { savedPlaysFromEspn } from "../nba/realPlays";
import {
  halvesFromSummary,
  neutralFlag,
  savedCbbBoxesFromSummary,
  savedCbbGame,
  savedCbbOddsFromSummary,
  savedCbbPoll,
  savedCbbStandingsFromEspn,
  mergeCbbTeams,
  savedCbbConference,
  savedCbbTeam,
  savedCbbTeamsWithConference,
  topClubIds,
  uniqueSavedCbbGames,
  type SavedCbbGame,
} from "./savedCbb";

const GAME = {
  id: "401921888",
  date: "2026-12-12T19:00Z",
  competitions: [
    {
      neutralSite: false,
      status: { type: { name: "STATUS_FINAL", state: "post", completed: true } },
      competitors: [
        { homeAway: "home", score: { value: 115 }, team: { id: "356", abbreviation: "ILL", location: "Illinois", name: "Fighting Illini", displayName: "Illinois Fighting Illini", color: "ff5f05" } },
        { homeAway: "away", score: { value: 63 }, team: { id: "213", abbreviation: "PSU", location: "Penn State", name: "Nittany Lions", displayName: "Penn State Nittany Lions", color: "041E42" } },
      ],
    },
  ],
};

describe("savedCbbGame", () => {
  it("keeps the posted scores and the neutral flag", () => {
    expect(savedCbbGame(GAME)).toMatchObject({
      id: "401921888",
      date: "2026-12-12",
      status: "final",
      away: "213",
      home: "356",
      awayScore: 63,
      homeScore: 115,
      neutral: false,
      venue: null,
    });
  });

  it("keeps the posted venue and does not guess one from a missing floor", () => {
    const posted = {
      ...GAME,
      competitions: [
        {
          ...GAME.competitions[0],
          venue: { id: "2127", fullName: "State Farm Center", address: { city: "Champaign", state: "IL" } },
        },
      ],
    };
    expect(savedCbbGame(posted)?.venue).toEqual({ id: "2127", name: "State Farm Center", city: "Champaign", state: "IL" });
    expect(savedCbbGame(GAME)?.venue).toBeNull();
  });

  it("leaves a scheduled score out, even when the feed posted 0", () => {
    const scheduled = {
      ...GAME,
      competitions: [{ ...GAME.competitions[0], status: { type: { name: "STATUS_SCHEDULED", state: "pre", completed: false } }, competitors: GAME.competitions[0]!.competitors.map((side) => ({ ...side, score: { value: 0 } })) }],
    };
    expect(savedCbbGame(scheduled)).toMatchObject({ status: "scheduled", awayScore: null, homeScore: null });
  });

  it("keeps a live score", () => {
    const live = {
      ...GAME,
      competitions: [{ ...GAME.competitions[0], status: { type: { name: "STATUS_IN_PROGRESS", state: "in", completed: false } } }],
    };
    expect(savedCbbGame(live)).toMatchObject({ status: "live", awayScore: 63, homeScore: 115 });
  });

  it("does not guess neutral from a missing flag", () => {
    expect(neutralFlag(undefined)).toBeNull();
    expect(neutralFlag("Las Vegas")).toBeNull();
    expect(neutralFlag(true)).toBe(true);
  });
});

describe("savedCbbTeam", () => {
  it("reads the club and prefixes no logo URL", () => {
    expect(savedCbbTeam(GAME.competitions[0]!.competitors[0]!.team)).toMatchObject({
      id: "356",
      abbr: "ILL",
      nickname: "Fighting Illini",
      color: "#ff5f05",
    });
  });
});

describe("mergeCbbTeams", () => {
  it("keeps a posted color when a later row has none", () => {
    const colored = savedCbbTeam(GAME.competitions[0]!.competitors[0]!.team)!;
    const blank = { ...colored, color: "#6B7280", conference: "Big Ten" };
    expect(mergeCbbTeams([colored, blank])).toEqual([{ ...colored, conference: "Big Ten" }]);
  });
});

describe("savedCbbConference", () => {
  it("fills a blank club conference from the standing, and leaves a missing standing blank", () => {
    const club = savedCbbTeam(GAME.competitions[0]!.competitors[0]!.team)!;
    const standings = [{ team: "356", conference: "Big Ten", conferenceRank: 1, wins: 1, losses: 0, home: null, road: null }];
    expect(savedCbbConference(club, standings)).toBe("Big Ten");
    expect(savedCbbConference({ ...club, conference: "Atlantic Coast" }, standings)).toBe("Atlantic Coast");
    expect(savedCbbConference(club, [])).toBeNull();
    expect(savedCbbTeamsWithConference([club], standings)[0]?.conference).toBe("Big Ten");
  });
});

describe("savedCbbBoxesFromSummary", () => {
  it("keeps minutes and the starter flag, and leaves a missed minute blank", () => {
    const rows = savedCbbBoxesFromSummary(
      {
        boxscore: {
          players: [
            {
              team: { id: "356" },
              statistics: [
                {
                  labels: ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST"],
                  athletes: [
                    { starter: true, athlete: { id: "1", displayName: "Roko Prkacin", position: { abbreviation: "F" } }, stats: ["27", "12", "6-11", "0-1", "0-0", "1", "3"] },
                    { starter: false, didNotPlay: true, athlete: { id: "2", displayName: "Bench Sit", position: { abbreviation: "G" } }, stats: [] },
                  ],
                },
              ],
            },
          ],
        },
      },
      savedCbbGame(GAME)!,
      new Set(["356"]),
    );
    expect(rows[0]).toMatchObject({ playerId: "1", min: 27, pts: 12, fg3m: 0, fgm: 6, fga: 11, starter: true });
    expect(rows[1]).toMatchObject({ playerId: "2", min: null, pts: null, fgm: null, fga: null, starter: false });
  });
});

describe("savedCbbOddsFromSummary", () => {
  it("reads the open and the close, and leaves OFF blank", () => {
    const game = savedCbbGame(GAME)!;
    const { open, latest } = savedCbbOddsFromSummary(
      {
        pickcenter: [
          {
            provider: { name: "Draft Kings" },
            pointSpread: { away: { open: { line: "+29.5", odds: "-105" }, close: { line: "+27.5", odds: "-106" } }, home: { open: { line: "-29.5", odds: "-115" }, close: { line: "-27.5", odds: "-114" } } },
            moneyline: { away: { open: { odds: "+4600" }, close: { odds: "+3600" } }, home: { open: { odds: "OFF" }, close: { odds: "-10000" } } },
            total: { over: { open: { line: "o172.5", odds: "-110" }, close: { line: "o176.5", odds: "-114" } }, under: { open: { line: "u172.5", odds: "-110" }, close: { line: "u176.5", odds: "-106" } } },
          },
        ],
      },
      game,
    );
    expect(open?.moneyline.home.price).toBeNull();
    expect(latest).toMatchObject({ book: "DK", spread: { home: { line: -27.5, price: -114 } }, moneyline: { away: { price: 3600 } }, total: { over: { line: 176.5 } } });
  });
});

describe("savedCbbStandingsFromEspn", () => {
  it("uses the club's spot in its conference list", () => {
    const rows = savedCbbStandingsFromEspn({
      children: [
        {
          name: "Big Ten Conference",
          standings: {
            entries: [
              {
                team: { id: "356" },
                stats: [
                  { name: "wins", value: 10 },
                  { name: "losses", value: 1 },
                  { name: "playoffSeed", value: 1 },
                  { name: "Home", displayValue: "7-0" },
                  { name: "Road", displayValue: "2-1" },
                ],
              },
            ],
          },
        },
      ],
    });
    expect(rows[0]).toMatchObject({ team: "356", conference: "Big Ten", conferenceRank: 1, wins: 10, losses: 1, home: { wins: 7, losses: 0 }, road: { wins: 2, losses: 1 } });
  });

  it("ranks a conference by winning percentage, then wins", () => {
    const rows = savedCbbStandingsFromEspn({
      children: [
        {
          name: "Big Ten Conference",
          standings: {
            entries: [
              { team: { id: "127" }, stats: [{ name: "wins", value: 10 }, { name: "losses", value: 1 }] },
              { team: { id: "356" }, stats: [{ name: "wins", value: 11 }, { name: "losses", value: 0 }] },
            ],
          },
        },
      ],
    });
    expect(rows.map((row) => [row.team, row.conferenceRank])).toEqual([
      ["356", 1],
      ["127", 2],
    ]);
  });
});

describe("savedCbbPoll", () => {
  it("reads the team id from a core ranking row", () => {
    const poll = savedCbbPoll(
      {
        date: "2026-12-14T08:00Z",
        ranks: [{ current: 1, team: { $ref: "http://sports.core.api.espn.com/v2/sports/basketball/leagues/mens-college-basketball/seasons/2027/teams/356?lang=en&region=us" } }],
      },
      7,
    );
    expect(poll).toMatchObject({ week: 7, publishedAt: "2026-12-14T08:00Z" });
    expect(topClubIds(poll)).toEqual(["356"]);
  });
});

describe("savedCbbPlaysFromEspn", () => {
  it("drops court spots", () => {
    const plays = savedPlaysFromEspn({
      boxscore: { players: [{ team: { id: "356", abbreviation: "ILL" }, statistics: [{ athletes: [{ athlete: { id: "1", displayName: "Roko Prkacin" } }] }] }] },
      plays: [
        {
          sequenceNumber: "1",
          text: "Roko Prkacin makes layup",
          period: { number: 1 },
          clock: { displayValue: "19:12" },
          homeScore: 2,
          awayScore: 0,
          scoringPlay: true,
          shootingPlay: true,
          scoreValue: 2,
          pointsAttempted: 2,
          coordinate: { x: 25, y: 0 },
          team: { id: "356" },
          participants: [{ athlete: { id: "1" } }],
          type: { text: "Layup" },
        },
      ],
    });
    expect(plays).toHaveLength(1);
    const dropped = plays.map((play) => ({ ...play, x: null, y: null }));
    expect(dropped[0]).toMatchObject({ x: null, y: null, names: ["Roko Prkacin"] });
  });
});

describe("halvesFromSummary", () => {
  it("keeps the later copy of a repeated game id", () => {
    const first: SavedCbbGame = {
      id: "1",
      date: "2026-12-22",
      startsAt: "2026-12-23T00:00:00.000Z",
      status: "live",
      away: "1",
      home: "2",
      awayScore: 40,
      homeScore: 38,
      awayHalves: null,
      homeHalves: null,
      neutral: null,
    };
    expect(uniqueSavedCbbGames([first, { ...first, status: "final", awayScore: 56 }])).toEqual([{ ...first, status: "final", awayScore: 56 }]);
  });

  it("reads the half scores from the header", () => {
    expect(
      halvesFromSummary({
        header: {
          competitions: [
            {
              competitors: [
                { homeAway: "home", linescores: [{ displayValue: "49" }, { displayValue: "66" }] },
                { homeAway: "away", linescores: [{ displayValue: "25" }, { displayValue: "38" }] },
              ],
            },
          ],
        },
      }),
    ).toEqual({ away: [25, 38], home: [49, 66] });
  });
});
