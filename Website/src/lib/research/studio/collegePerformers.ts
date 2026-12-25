import type { BoardRow } from "@/lib/research/broadcast/playerBoard";
import { LEAGUE_PERFORMER_COUNT, PERFORMER_MIN_SAMPLE } from "@/lib/research/broadcast/playerBoard";
import type { LeaderBoardRow } from "./leaderBoard";

/** Last-10 hit rates for lined college players with a real sample. */
export function collegePerformers(rows: readonly LeaderBoardRow[]): BoardRow[] {
  const byPlayer = new Map<string, LeaderBoardRow>();
  for (const row of rows) {
    if (row.target.kind !== "player") continue;
    const have = byPlayer.get(row.target.playerId);
    const featured = row.target.stat === "PTS" || !have;
    if (!have || featured) byPlayer.set(row.target.playerId, row);
  }
  return [...byPlayer.values()]
    .flatMap((row) => {
      if (row.target.kind !== "player" || row.line === null) return [];
      const sample = row.lastTen.length;
      if (sample < PERFORMER_MIN_SAMPLE) return [];
      const hits = row.lastTen.filter(Boolean).length;
      const rate = sample > 0 ? hits / sample : null;
      return [
        {
          id: row.target.playerId,
          name: row.name,
          position: "",
          headshotKey: row.headshotKey,
          teamAbbr: row.team.abbr,
          matchup: row.matchupLabel,
          gameId: row.gameId,
          out: false,
          stat: row.target.stat,
          line: row.line,
          overPrice: row.price,
          grade: row.grade,
          hits,
          total: sample,
          rate,
          bars: [],
          defenseRank: null,
          byStat: {},
        } satisfies BoardRow,
      ];
    })
    .sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1) || (b.total ?? 0) - (a.total ?? 0) || a.name.localeCompare(b.name))
    .slice(0, LEAGUE_PERFORMER_COUNT);
}
