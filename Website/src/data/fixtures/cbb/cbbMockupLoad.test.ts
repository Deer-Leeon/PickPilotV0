import { describe, expect, it } from "vitest";
import { apRankBefore } from "@/lib/research/studio/mockupTop25";
import saved from "./games.json";
import pollsFile from "./polls.json";
import teamsFile from "./teams.json";
import type { SavedCbbGame, SavedCbbPoll, SavedCbbTeam } from "./savedCbb";

function savedGames(): SavedCbbGame[] {
  return saved as SavedCbbGame[];
}
import { namesMatch } from "@/lib/research/studio/mockupLive";
import { mockupPreview } from "@/lib/research/studio/mockupPreview";
import {
  loadMockupCbbBench,
  loadMockupCbbCast,
  loadMockupCbbLastFive,
  loadMockupCbbLineups,
  loadMockupCbbLive,
  loadMockupCbbOdds,
  loadMockupCbbRest,
  loadMockupCbbSplits,
  loadMockupCbbStandings,
  loadMockupCbbTop25,
  loadMockupCbbUsage,
  loadMockupCbbWin,
} from "./cbbMockupLoad";

describe("college mockup loaders", () => {
  it("names five college players whose ids cannot collide with NBA ids", () => {
    const cast = loadMockupCbbCast();
    expect(cast).toHaveLength(5);
    expect(new Set(cast.map((player) => player.teamAbbr)).size).toBe(5);
    for (const player of cast) {
      expect(player.id.startsWith("cbb-")).toBe(true);
      expect(player.headshotKey).toBeNull();
      expect(player.mates.some((mate) => mate.id === player.id && mate.pts > 0)).toBe(true);
    }
  });

  it("counts both clubs' rest from the saved college schedule", () => {
    const rest = loadMockupCbbRest();
    expect(rest.map((row) => row.playerId)).toEqual(loadMockupCbbCast().map((player) => player.id));
    for (const row of rest) {
      expect(row.gameDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(row.opponent?.team.id).not.toBe(row.club.team.id);
      for (const club of [row.club, row.opponent!]) {
        expect(club.restDays === null || club.restDays >= 0).toBe(true);
        expect(club.window).toHaveLength(8);
      }
    }
  });

  it("joins each player to a matchup or a latest final from the saved season", () => {
    const ids = loadMockupCbbCast().map((player) => player.id);
    expect(loadMockupCbbWin().map((row) => row.playerId)).toEqual(ids);
    const lastFive = loadMockupCbbLastFive();
    expect(lastFive.map((row) => row.playerId)).toEqual(ids);
    expect(lastFive.every((row) => (row.away?.games.length ?? 0) > 0 && (row.home?.games.length ?? 0) > 0)).toBe(true);
    expect(loadMockupCbbStandings().every((row) => row.away && row.home && row.away.conference)).toBe(true);
    expect(loadMockupCbbOdds().map((row) => row.playerId)).toEqual(ids);
    const polls = pollsFile as SavedCbbPoll[];
    for (const row of lastFive) {
      if (!row.away || !row.home || !row.gameDate) continue;
      const awayId = row.away.team.id.replace(/^cbb-/, "");
      const game = savedGames().find((entry) => entry.date === row.gameDate && (entry.away === awayId || entry.home === awayId));
      expect(game, row.playerId).toBeDefined();
      for (const club of [row.away, row.home]) {
        expect(club.rank, club.team.abbr).toBe(apRankBefore(polls, club.team.id.replace(/^cbb-/, ""), game!.startsAt));
      }
    }
    const live = loadMockupCbbLive();
    expect(live.every((row) => row.periods === "halves" && row.spotsSaved === false && (row.plays?.length ?? 0) > 0)).toBe(true);
    expect(live.every((row) => row.plays?.every((play) => play.x === null && play.y === null))).toBe(true);
    for (const row of live) {
      const names = row.plays!.flatMap((play) => play.names);
      for (const side of ["away", "home"] as const) {
        const starters = row.rosters?.[side].filter((entry) => entry.starter) ?? [];
        expect(starters, `${row.playerId} ${side}`).toHaveLength(5);
        for (const starter of starters) expect(names.some((name) => namesMatch(name, starter.name)), starter.name).toBe(true);
      }
    }
    expect(loadMockupCbbBench().every((row) => row.away && row.home)).toBe(true);
    expect(loadMockupCbbTop25().map((row) => row.playerId)).toEqual(ids);
    expect(loadMockupCbbSplits().every((row) => row.away && row.home)).toBe(true);
  });

  it("gives each club points per game at a venue exactly when it has a record there", () => {
    for (const row of loadMockupCbbSplits()) {
      for (const club of [row.away, row.home]) {
        if (!club) continue;
        for (const venue of ["home", "road", "neutral"] as const) {
          expect(club.points[venue] === null, `${club.team.abbr} ${venue}`).toBe(club[venue] === null);
          if (club.points[venue] !== null) expect(club.points[venue], `${club.team.abbr} ${venue}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("counts each club's Top 25 tiles from finals before tip, with the best win at the highest rank beaten", () => {
    const games = savedGames();
    for (const row of loadMockupCbbTop25()) {
      if (!row.away || !row.home || !row.gameDate) continue;
      const tip = games.find(
        (game) => game.date === row.gameDate && (game.away === row.away!.team.id.replace(/^cbb-/, "") || game.home === row.away!.team.id.replace(/^cbb-/, "")),
      )?.startsAt;
      expect(tip, row.playerId).toBeDefined();
      for (const club of [row.away, row.home]) {
        const { tiles, games: ranked } = club;
        const played = (record: { wins: number; losses: number } | null) => (record ? record.wins + record.losses : 0);
        expect(played(tiles.top25) + played(tiles.unranked), club.team.abbr).toBeLessThanOrEqual(played(tiles.overall));
        const espnId = club.team.id.replace(/^cbb-/, "");
        const before = games.filter(
          (game) =>
            game.status === "final" &&
            game.awayScore !== null &&
            game.homeScore !== null &&
            !(game.awayScore === 0 && game.homeScore === 0) &&
            game.startsAt < tip! &&
            (game.away === espnId || game.home === espnId),
        );
        expect(played(tiles.overall), club.team.abbr).toBe(before.length);
        if (tiles.bestWin) {
          const beaten = ranked.filter((game) => game.score > game.opponentScore).map((game) => game.rank);
          expect(beaten, club.team.abbr).toContain(tiles.bestWin.rank);
          expect(tiles.bestWin.rank, club.team.abbr).toBe(Math.min(...beaten));
        } else {
          expect(ranked.every((game) => game.score < game.opponentScore), club.team.abbr).toBe(true);
        }
      }
    }
  });
  it("draws both clubs' five starters in the latest final, with his club's figures from earlier games", () => {
    const cast = loadMockupCbbCast();
    const rows = loadMockupCbbLineups();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const row of rows) {
      expect(row.away?.starters).toHaveLength(5);
      expect(row.home?.starters).toHaveLength(5);
      const mine = row.side === "away" ? row.away : row.home;
      expect(mine?.figures.pts.games).toBeGreaterThanOrEqual(3);
      expect(mine?.figures.reb.value).not.toBeNull();
      expect(row.away?.figureSamples).toBeUndefined();
      expect(row.home?.figureSamples).toBeUndefined();
      expect(row.away?.rankSamples).toBeUndefined();
      expect(row.home?.rankSamples).toBeUndefined();
      for (const club of [row.away, row.home]) {
        for (const figure of Object.values(club?.figures ?? {})) {
          if (figure.games < 3) expect(figure.value).toBeNull();
        }
        for (const starter of club?.starters ?? []) {
          expect(starter.player.id.startsWith("cbb-")).toBe(true);
          expect(starter.samples.h2h.averages).toBeNull();
          expect(starter.samples.h2h.games).toBe(0);
        }
      }
    }
  });
  it("draws both clubs in the next game over their saved seasons, with attempts", () => {
    const cast = loadMockupCbbCast();
    const rows = loadMockupCbbUsage();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const row of rows) {
      expect(row.side).not.toBeNull();
      for (const club of [row.away, row.home]) {
        expect(club?.games).toBeGreaterThanOrEqual(3);
        const points = club?.mates.reduce((sum, mate) => sum + mate.pts, 0) ?? 0;
        const attempts = club?.mates.reduce((sum, mate) => sum + (mate.fga ?? 0), 0) ?? 0;
        expect(attempts).toBeGreaterThanOrEqual(points / 3);
      }
      const mine = row.side === "away" ? row.away : row.home;
      expect(mine?.mates.some((mate) => mate.id === row.playerId && mate.fga !== null)).toBe(true);
    }
  });

  it("carries each club's record before tip on the Odds rows, counted from the saved finals", () => {
    const games = savedGames();
    for (const row of loadMockupCbbOdds()) {
      if (!row.gameDate) continue;
      for (const side of [row.away, row.home]) {
        if (!side) continue;
        const id = side.team.id.replace(/^cbb-/, "");
        let wins = 0;
        let losses = 0;
        for (const game of games) {
          if (game.date >= row.gameDate || game.status !== "final" || game.awayScore === null || game.homeScore === null || game.awayScore === game.homeScore) continue;
          if (game.away !== id && game.home !== id) continue;
          const won = game.away === id ? game.awayScore > game.homeScore : game.homeScore > game.awayScore;
          if (won) wins += 1;
          else losses += 1;
        }
        expect(`${side.record.wins}-${side.record.losses}`, side.team.abbr).toBe(`${wins}-${losses}`);
      }
    }
  });

  it("carries the saved neutral-site flag for each club's next game", () => {
    const abbr = new Map((teamsFile as SavedCbbTeam[]).map((team) => [team.id, team.abbr]));
    for (const row of loadMockupCbbSplits()) {
      if (!row.gameDate || !row.away || !row.home) continue;
      const game = savedGames().find(
        (entry) => entry.date === row.gameDate && abbr.get(entry.away) === row.away?.team.abbr && abbr.get(entry.home) === row.home?.team.abbr,
      );
      expect(game, row.playerId).toBeDefined();
      expect(row.neutral, row.playerId).toBe(game?.neutral ?? null);
    }
  });

  it("writes a preview for every college player from the college widgets, with no report sentence", () => {
    const pick = <T extends { playerId: string }>(rows: readonly T[], id: string) => rows.find((row) => row.playerId === id);
    const [rest, win, lastFive, standings, odds, splits] = [
      loadMockupCbbRest(),
      loadMockupCbbWin(),
      loadMockupCbbLastFive(),
      loadMockupCbbStandings(),
      loadMockupCbbOdds(),
      loadMockupCbbSplits(),
    ];
    for (const player of loadMockupCbbCast()) {
      const split = pick(splits, player.id);
      const preview = mockupPreview({
        rest: pick(rest, player.id),
        win: pick(win, player.id),
        lastFive: pick(lastFive, player.id),
        standings: pick(standings, player.id),
        odds: pick(odds, player.id),
        splits: split,
        schools: true,
      });
      expect(preview).not.toBeNull();
      const text = preview?.sentences.join(" ") ?? "";
      expect(preview?.neutral).toBe(split?.neutral === true);
      if (split?.neutral === true) expect(text).not.toContain("visit");
      expect(text).not.toContain(" is out ");
      expect(text).not.toMatch(/ is (questionable|doubtful|probable) for /);
      expect(text).not.toMatch(/\b[Tt]he [A-Z]/);
    }
  });
});
