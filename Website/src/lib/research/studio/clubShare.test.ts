import { describe, expect, it } from "vitest";
import { clubShareBySample, clubShareTotals, type ClubShareGame } from "./clubShare";

function game(date: string, opponentAbbr: string, players: ClubShareGame["players"], season = 2026): ClubShareGame {
  return { date, season, opponentAbbr, players };
}

const ann = (pts: number, fg3m: number | null = 1) => ({ id: "ann", name: "Ann", pts, reb: 1, ast: 1, fg3m });
const ben = (pts: number, fg3m: number | null = 0) => ({ id: "ben", name: "Ben", pts, reb: 2, ast: 0, fg3m });

describe("clubShareTotals", () => {
  it("sums each player who logged minutes and leaves a missed game out", () => {
    const totals = clubShareTotals([
      game("2026-11-01", "NYK", [ann(20), ben(8)]),
      game("2026-11-03", "BOS", [ann(10)]),
    ]);
    expect(totals).toEqual({
      games: 2,
      players: [
        { id: "ann", name: "Ann", pts: 30, reb: 2, ast: 2, fg3m: 2 },
        { id: "ben", name: "Ben", pts: 8, reb: 2, ast: 0, fg3m: 0 },
      ],
    });
  });

  it("sums recorded makes, leaves a missing three out, and keeps a made zero", () => {
    const totals = clubShareTotals([
      game("2026-11-01", "NYK", [ann(20, 2), ben(8, 0)]),
      game("2026-11-03", "BOS", [ann(10, null), ben(4, null)]),
      game("2026-11-05", "MIA", [ann(12, 1)]),
    ]);
    expect(totals?.players.find((player) => player.id === "ann")?.fg3m).toBe(3);
    expect(totals?.players.find((player) => player.id === "ben")?.fg3m).toBe(0);
  });

  it("keeps a player blank when every box in the sample missed threes", () => {
    const totals = clubShareTotals([
      game("2026-11-01", "NYK", [ann(20, null)]),
      game("2026-11-03", "BOS", [ann(10, null)]),
    ]);
    expect(totals?.players.find((player) => player.id === "ann")?.fg3m).toBeNull();
    expect(totals?.players.find((player) => player.id === "ann")?.pts).toBe(30);
  });

  it("returns null when the sample has no played games", () => {
    expect(clubShareTotals([])).toBeNull();
  });
});

describe("clubShareBySample", () => {
  const current = [
    game("2026-11-01", "NYK", [ann(10)]),
    game("2026-11-03", "BOS", [ann(11)]),
    game("2026-11-05", "MIA", [ann(12)]),
    game("2026-11-07", "CHI", [ann(13)]),
    game("2026-11-09", "ATL", [ann(14)]),
    game("2026-11-11", "NYK", [ann(15), ben(4)]),
  ];
  const prior = [game("2026-03-01", "NYK", [ann(9)], 2025)];

  it("takes last 5 from the club's newest five games, not each player's own last five", () => {
    const share = clubShareBySample(current, prior, "NYK");
    expect(share.l5?.games).toBe(5);
    expect(share.l5?.players.find((player) => player.id === "ann")?.pts).toBe(11 + 12 + 13 + 14 + 15);
    expect(share.season?.games).toBe(6);
    expect(share.season?.players.find((player) => player.id === "ann")?.pts).toBe(10 + 11 + 12 + 13 + 14 + 15);
  });

  it("counts head to head in both seasons and keeps last season on its own switch", () => {
    const share = clubShareBySample(current, prior, "NYK");
    expect(share.h2h?.games).toBe(3);
    expect(share.h2h?.players.find((player) => player.id === "ann")?.pts).toBe(9 + 10 + 15);
    expect(share.prior?.games).toBe(1);
    expect(share.prior?.players.find((player) => player.id === "ann")?.pts).toBe(9);
  });

  it("leaves a sample blank when the club has no games in it", () => {
    const share = clubShareBySample(current, [], "LAL");
    expect(share.h2h).toBeNull();
    expect(share.prior).toBeNull();
    expect(clubShareBySample([], [], "NYK")).toEqual({
      h2h: null,
      l5: null,
      l10: null,
      l20: null,
      season: null,
      prior: null,
    });
  });

  it("does not fill this season from last season when this season has no games", () => {
    const share = clubShareBySample([], prior, "NYK");
    expect(share.season).toBeNull();
    expect(share.l5).toBeNull();
    expect(share.l10).toBeNull();
    expect(share.l20).toBeNull();
    expect(share.prior?.games).toBe(1);
    expect(share.prior?.players.find((player) => player.id === "ann")?.pts).toBe(9);
    expect(share.h2h?.games).toBe(1);
  });

  it("leaves head to head blank when the clubs have not met, even if the club has other games", () => {
    const share = clubShareBySample(current, prior, "LAL");
    expect(share.h2h).toBeNull();
    expect(share.season?.games).toBe(6);
    expect(share.prior?.games).toBe(1);
  });
});

describe("clubShareTotals missed players", () => {
  it("leaves a player out when he logged no minutes in the sample, and does not add a zero line", () => {
    const totals = clubShareTotals([
      game("2026-11-01", "NYK", [ann(20)]),
      game("2026-11-03", "BOS", [ann(10)]),
    ]);
    expect(totals?.players.map((player) => player.id)).toEqual(["ann"]);
    expect(totals?.players.find((player) => player.id === "ben")).toBeUndefined();
  });
});
