import { describe, expect, it } from "vitest";
import { clubShare, indexShareGames, loadClubShare } from "./realShareLoad";
import type { SavedPlayerGame } from "./realGoat";
import { loadRealGames } from "./realSchedule";
import logs from "./real-player-games.json";
import lineups from "./real-lineups.json";
import type { SavedLineup } from "./realGoat";

function row(
  date: string,
  playerId: number,
  min: number | null,
  pts: number,
  team = "BOS",
  extras: Partial<SavedPlayerGame> = {},
): SavedPlayerGame {
  return {
    season: 2026,
    date,
    away: "BOS",
    home: "ATL",
    team,
    playerId,
    name: `P${playerId}`,
    position: "G",
    min,
    pts,
    reb: 1,
    ast: 1,
    ...extras,
  } as SavedPlayerGame;
}

const slugs = new Map([
  [1, "p1"],
  [2, "p2"],
  [9, "traded"],
]);

describe("clubShare", () => {
  const index = indexShareGames(
    [
      row("2026-11-01", 1, 32, 20),
      row("2026-11-01", 2, 18, 8),
      row("2026-11-03", 1, 30, 10),
      row("2026-11-03", 2, 0, 0),
      row("2026-11-05", 1, 28, 12),
      row("2026-11-05", 9, 22, 14, "ATL", { away: "BOS", home: "ATL" }),
    ],
    slugs,
  );

  it("counts only games before the date, and leaves a missed game out", () => {
    const share = clubShare(index, "BOS", "2026-11-05", "ATL");
    expect(share.season?.games).toBe(2);
    expect(share.season?.players.find((player) => player.id === "p1")?.pts).toBe(30);
    expect(share.season?.players.find((player) => player.id === "p2")?.pts).toBe(8);
    expect(clubShare(index, "BOS", "2026-11-01", "ATL").season).toBeNull();
  });

  it("does not need a saved lineup, and ignores a player's other club", () => {
    const share = clubShare(index, "BOS", "2026-12-01", "ATL");
    expect(share.season?.players.map((player) => player.id).sort()).toEqual(["p1", "p2"]);
    expect(clubShare(index, "ATL", "2026-12-01", "BOS").season?.players.map((player) => player.id)).toEqual(["traded"]);
  });

  it("copies recorded makes and leaves a missing three blank", () => {
    const packed = indexShareGames(
      [
        row("2026-11-01", 1, 32, 20, "BOS", { fg3m: 2 }),
        row("2026-11-03", 1, 30, 10, "BOS", { fg3m: null }),
        row("2026-11-05", 1, 28, 12, "BOS", { fg3m: 0 }),
        row("2026-11-01", 2, 18, 8, "BOS", { fg3m: null }),
      ],
      slugs,
    );
    const share = clubShare(packed, "BOS", "2026-12-01", "ATL");
    expect(share.season?.players.find((player) => player.id === "p1")?.fg3m).toBe(2);
    expect(share.season?.players.find((player) => player.id === "p2")?.fg3m).toBeNull();
  });

  it("leaves a zero-minute or missing-minute box out, even when the row carries points", () => {
    const packed = indexShareGames(
      [
        row("2026-11-01", 1, 32, 20),
        row("2026-11-01", 2, 0, 18),
        row("2026-11-03", 1, 30, 10),
        row("2026-11-03", 3, null, 12),
      ],
      new Map([
        [1, "p1"],
        [2, "p2"],
        [3, "p3"],
      ]),
    );
    const share = clubShare(packed, "BOS", "2026-12-01", "ATL");
    expect(share.season?.players.map((player) => player.id)).toEqual(["p1"]);
    expect(share.season?.players.find((player) => player.id === "p2")).toBeUndefined();
    expect(share.season?.players.find((player) => player.id === "p3")).toBeUndefined();
  });

  it("keeps every sample blank when the club has no boxes before the date", () => {
    expect(clubShare(index, "NYK", "2026-12-01", "BOS")).toEqual({
      h2h: null,
      l5: null,
      l10: null,
      l20: null,
      season: null,
      prior: null,
    });
    expect(clubShare(index, "BOS", "2026-11-01", "ATL")).toEqual({
      h2h: null,
      l5: null,
      l10: null,
      l20: null,
      season: null,
      prior: null,
    });
  });

  it("keeps the 2025-26 openers blank: no boxes before that date, so H2H and season stay empty", () => {
    const saved = indexShareGames(logs as SavedPlayerGame[], new Map());
    for (const abbr of ["HOU", "OKC"] as const) {
      const share = clubShare(saved, abbr, "2025-10-21", abbr === "HOU" ? "OKC" : "HOU");
      expect(share.h2h).toBeNull();
      expect(share.season).toBeNull();
      expect(share.l5).toBeNull();
      expect(share.prior).toBeNull();
    }
  });

  it("gives a club with saved boxes a season split even when tonight's five is missing", () => {
    const saved = indexShareGames(logs as SavedPlayerGame[], new Map());
    const lineupByGame = new Map((lineups as SavedLineup[]).map((lineup) => [`${lineup.date}|${lineup.away}|${lineup.home}`, lineup]));
    const unposted = loadRealGames().find((game) => {
      if (game.status !== "scheduled") return false;
      const lineup = lineupByGame.get(`${game.date}|${game.away.team.abbr}|${game.home.team.abbr}`);
      const starters = lineup ? [...lineup.awayPlayers, ...lineup.homePlayers].filter((player) => player.starter) : [];
      return starters.length < 10;
    });
    const game = unposted ?? loadRealGames().find((row) => row.status === "scheduled");
    expect(game).toBeDefined();
    const packed = loadClubShare([game!]);
    expect(packed[0]?.away.season?.players.length ?? 0).toBeGreaterThan(5);
    expect(packed[0]?.home.season?.players.length ?? 0).toBeGreaterThan(5);
    expect(clubShare(saved, game!.away.team.abbr, game!.date, game!.home.team.abbr).season?.games).toBeGreaterThan(0);
  });
});
