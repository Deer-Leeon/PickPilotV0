import { describe, expect, it } from "vitest";
import {
  goatCbbBox,
  goatCbbGame,
  goatCbbOdds,
  goatCbbPlay,
  goatCbbPollRanks,
  goatCbbStanding,
  mapCbbTeams,
  savedCbbGameFromGoat,
} from "./savedCbbGoat";
import type { SavedCbbGame, SavedCbbTeam } from "./savedCbb";

const ILL_ESPN: SavedCbbTeam = {
  id: "356",
  abbr: "ILL",
  city: "Illinois",
  nickname: "Fighting Illini",
  fullName: "Illinois Fighting Illini",
  color: "#ff5f05",
  conference: "Big Ten",
};

const ND_ESPN: SavedCbbTeam = {
  id: "87",
  abbr: "ND",
  city: "Notre Dame",
  nickname: "Fighting Irish",
  fullName: "Notre Dame Fighting Irish",
  color: "#0c2340",
  conference: "Atlantic Coast",
};

const ILL_GOAT = { id: 113, conference_id: 10, name: "Fighting Illini", full_name: "Illinois Fighting Illini", college: "Illinois", abbreviation: "ILL" };
const ND_GOAT = { id: 11, conference_id: 1, name: "Fighting Irish", full_name: "Notre Dame Fighting Irish", college: "Notre Dame", abbreviation: "ND" };

const FINAL = {
  id: 10882407,
  date: "2026-11-01T14:30:00.000Z",
  season: 2026,
  status: "post",
  status_state: "final",
  home_team: ILL_GOAT,
  visitor_team: ND_GOAT,
  home_score: 72,
  away_score: 74,
  home_score_h1: 35,
  away_score_h1: 31,
  home_score_h2: 37,
  away_score_h2: 43,
  home_ot_scores: null,
  away_ot_scores: null,
};

describe("NCAAB GOAT reducers", () => {
  it("joins a ranked club to its ESPN id", () => {
    const mapped = mapCbbTeams(
      [
        { vendorId: "113", abbr: "ILL", college: "Illinois", nickname: "Fighting Illini", fullName: "Illinois Fighting Illini", conferenceId: "10" },
        { vendorId: "11", abbr: "ND", college: "Notre Dame", nickname: "Fighting Irish", fullName: "Notre Dame Fighting Irish", conferenceId: "1" },
      ],
      [ILL_ESPN, ND_ESPN],
    );
    expect(mapped.ids).toEqual([
      { vendorId: "113", id: "356" },
      { vendorId: "11", id: "87" },
    ]);
    expect(mapped.teams.find((team) => team.id === "356")?.abbr).toBe("ILL");
    const poll = goatCbbPollRanks(
      { data: [{ poll: "ap", team: ILL_GOAT, week: 8, rank: 1 }, { poll: "coach", team: ILL_GOAT, week: 8, rank: 1 }] },
      new Map([["113", "356"]]),
    );
    expect(poll).toEqual({ week: 8, ranks: [{ team: "356", rank: 1, abbr: "ILL", name: "Illinois Fighting Illini" }] });
  });

  it("keeps a final's halves and leaves a scheduled score blank", () => {
    const draft = goatCbbGame(FINAL);
    expect(draft).toMatchObject({ status: "final", awayScore: 74, homeScore: 72, awayHalves: [31, 43], homeHalves: [35, 37] });
    const saved = savedCbbGameFromGoat(draft!, new Map([["11", "87"], ["113", "356"]]), "10882407");
    expect(saved).toMatchObject({ away: "87", home: "356", awayScore: 74, homeScore: 72, neutral: null });
    expect(saved?.neutral).toBeNull();

    const scheduled = goatCbbGame({ ...FINAL, status_state: "scheduled", home_score: 0, away_score: 0, home_score_h1: null, away_score_h1: null, home_score_h2: null, away_score_h2: null });
    expect(scheduled).toMatchObject({ status: "scheduled", awayScore: null, homeScore: null, awayHalves: null, homeHalves: null });

    const evening = goatCbbGame({ ...FINAL, date: "2026-12-23T00:00:00.000Z" });
    expect(evening?.date).toBe("2026-12-22");
  });

  it("saves a posted line and leaves a missing line out", () => {
    const game: SavedCbbGame = {
      id: "10882407",
      date: "2026-11-01",
      startsAt: "2026-11-01T14:30:00.000Z",
      status: "scheduled",
      away: "87",
      home: "356",
      awayScore: null,
      homeScore: null,
      awayHalves: null,
      homeHalves: null,
      neutral: null,
    };
    const games = new Map([["10882407", game]]);
    expect(
      goatCbbOdds(
        {
          game_id: 10882407,
          vendor: "draftkings",
          spread_home_value: "-4.5",
          spread_home_odds: -110,
          spread_away_value: "4.5",
          spread_away_odds: -110,
          moneyline_home_odds: -180,
          moneyline_away_odds: 150,
          total_value: "144.5",
          total_over_odds: -110,
          total_under_odds: -110,
        },
        games,
      ),
    ).toMatchObject({ book: "DK", spread: { home: { line: -4.5, price: -110 } } });
    expect(goatCbbOdds({ game_id: 10882407, vendor: "fanatics", spread_home_odds: -110 }, games)).toBeNull();
    expect(
      goatCbbOdds(
        {
          game_id: 10882407,
          vendor: "draftkings",
          moneyline_home_odds: -100000,
          moneyline_away_odds: 70000,
        },
        games,
      ),
    ).toBeNull();
  });

  it("leaves a missing minute and the starter flag blank", () => {
    const game: SavedCbbGame = {
      id: "10882407",
      date: "2026-11-01",
      startsAt: "2026-11-01T14:30:00.000Z",
      status: "final",
      away: "87",
      home: "356",
      awayScore: 74,
      homeScore: 72,
      awayHalves: [31, 43],
      homeHalves: [35, 37],
      neutral: false,
    };
    const players = new Map<string, string>();
    const played = goatCbbBox(
      {
        player: { id: 85748, first_name: "Brady", last_name: "Koehler", position: "F" },
        team: ND_GOAT,
        game: { id: 10882407 },
        min: "25",
        pts: 16,
        reb: 8,
        ast: 1,
        fg3m: 1,
        fgm: 6,
        fga: 13,
      },
      new Map([["10882407", game]]),
      new Map([["11", "87"]]),
      players,
    );
    expect(played).toMatchObject({ playerId: "85748", min: 25, pts: 16, starter: null });
    const sat = goatCbbBox(
      {
        player: { id: 1, first_name: "Bench", last_name: "Sit", position: "G" },
        team: ND_GOAT,
        game: { id: 10882407 },
        min: null,
        pts: 0,
        reb: 0,
        ast: 0,
      },
      new Map([["10882407", game]]),
      new Map([["11", "87"]]),
      players,
    );
    expect(sat).toMatchObject({ min: null, pts: null, reb: null, ast: null, starter: null });
  });

  it("joins a standing and a play without inventing a court spot", () => {
    const standing = goatCbbStanding(
      { team: ILL_GOAT, conference: { short_name: "Big Ten" }, wins: 11, losses: 1, home_record: "7-0", away_record: "2-1", playoff_seed: 5 },
      new Map([["113", "356"]]),
    );
    expect(standing).toMatchObject({ team: "356", conference: "Big Ten", wins: 11, losses: 1, home: { wins: 7, losses: 0 } });
    expect(goatCbbPlay({ order: 1, type: "Jumpball", text: "Start game", home_score: 0, away_score: 0, period: 1, clock: "20:00", scoring_play: false, score_value: 0 })).toMatchObject({
      order: 1,
      x: null,
      y: null,
    });
    expect(goatCbbPlay({ order: 2, type: "JumpShot", text: "Jamier Jones misses 11-foot jumper", home_score: 0, away_score: 0, period: 1, clock: "19:12", scoring_play: false, score_value: 0 })).toMatchObject({
      shooting: true,
      pointsAttempted: 2,
    });
  });

  it("does not let a lower-division club take a D-I abbreviation", () => {
    const mapped = mapCbbTeams(
      [
        { vendorId: "999", abbr: "ILL", college: "Illinois College", nickname: "Blueboys", fullName: "Illinois College Blueboys", conferenceId: null },
        { vendorId: "113", abbr: "ILL", college: "Illinois", nickname: "Fighting Illini", fullName: "Illinois Fighting Illini", conferenceId: "10" },
      ],
      [ILL_ESPN],
    );
    expect(mapped.ids).toEqual([{ vendorId: "113", id: "356" }]);
    expect(mapped.missed).toEqual(["ILL Illinois College Blueboys"]);
  });
});
