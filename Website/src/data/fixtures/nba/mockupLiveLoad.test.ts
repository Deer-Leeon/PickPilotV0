import { describe, expect, it } from "vitest";
import { boxGroups } from "@/lib/research/studio/liveSummary";
import { boxScore, namesMatch } from "@/lib/research/studio/mockupLive";
import logs from "./real-player-games.json";
import type { SavedPlayerGame } from "./realGoat";
import { loadMockupCast } from "./realMatchupLoad";
import { loadMockupLive } from "./mockupLiveLoad";

describe("loadMockupLive", () => {
  it("gives each of the five players his club's latest final and a saved tape", () => {
    const cast = loadMockupCast();
    const rows = loadMockupLive();
    expect(rows.map((row) => row.playerId)).toEqual(cast.map((player) => player.id));
    for (const [index, row] of rows.entries()) {
      expect(row.teamAbbr).toBe(cast[index]?.teamAbbr);
      expect(row.missing).toBeNull();
      expect(row.game).not.toBeNull();
      expect(row.plays?.length).toBeGreaterThan(0);
      expect(row.game?.away.abbr === row.teamAbbr || row.game?.home.abbr === row.teamAbbr).toBe(true);
    }
  });

  it("rebuilds each saved player's points from the tape at the last play", () => {
    const seen = new Set<string>();
    for (const row of loadMockupLive()) {
      if (!row.game || !row.plays) continue;
      const key = `${row.game.date}|${row.game.away.abbr}|${row.game.home.abbr}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const box = boxScore(row.plays, null);
      const saved = (logs as SavedPlayerGame[]).filter(
        (line) => line.date === row.game!.date && line.away === row.game!.away.abbr && line.home === row.game!.home.abbr && line.min !== null && line.min > 0,
      );
      expect(saved.length).toBeGreaterThan(0);
      for (const line of saved) {
        const matches = box.filter((player) => namesMatch(player.name, line.name));
        const found = matches.find((player) => player.name === line.name) ?? matches[0];
        expect(found, `${line.name} ${key}`).toBeDefined();
        expect(found?.pts, `${line.name} ${key}`).toBe(line.pts);
      }
    }
  });

  it("names five starters a side from the played lineup, each found on the tape", () => {
    for (const row of loadMockupLive()) {
      expect(row.rosters, row.playerId).not.toBeNull();
      const names = new Set(row.plays!.flatMap((play) => play.names));
      for (const side of ["away", "home"] as const) {
        const starters = row.rosters![side].filter((entry) => entry.starter);
        expect(starters, `${row.playerId} ${side}`).toHaveLength(5);
        for (const starter of starters) expect([...names].some((name) => namesMatch(name, starter.name)), starter.name).toBe(true);
        const groups = boxGroups(boxScore(row.plays!, null), row.rosters, side, row.game![side].abbr);
        expect(groups.starters?.every((entry) => entry.pts !== null)).toBe(true);
      }
    }
  });
});
