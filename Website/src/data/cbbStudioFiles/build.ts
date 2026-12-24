import type { SearchPlayer } from "@/lib/search/catalog";
import { packGames, packShellSeason, type PackedGames } from "@/lib/shellSeason";
import { clubRecords } from "@/lib/slateTeams";
import { cbbGames } from "../cbbSchedule";
import type { SavedCbb } from "../savedCbbLoad";
import type { SearchFile, ShellFile } from "../studioFiles/format";

/** The college pack a deploy carries, beside the NBA `.studio-files`. */
export const CBB_STUDIO_PACK_DIR = ".studio-files-cbb";

export const CBB_SHARED_KEYS = ["shell", "search", "season"] as const;
export type CbbSharedKey = (typeof CBB_SHARED_KEYS)[number];

export interface CbbSharedFiles {
  shell: ShellFile;
  search: SearchFile;
  season: PackedGames;
}

function gamesOf(saved: SavedCbb) {
  return cbbGames(saved);
}

function searchPlayers(saved: SavedCbb): SearchPlayer[] {
  const seen = new Map<string, { name: string; team: string; position: string; date: string }>();
  for (const row of saved.logs) {
    const have = seen.get(row.playerId);
    if (!have || row.date > have.date) seen.set(row.playerId, { name: row.name, team: row.team, position: row.position, date: row.date });
  }
  const players: SearchPlayer[] = [];
  for (const [id, row] of seen) {
    players.push({
      id: `cbb-${id}`,
      name: row.name,
      teamId: `cbb-${row.team}`,
      position: row.position,
      headshotKey: null,
    });
  }
  players.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return players;
}

/** The college files Studio reads, worked out from a save that has already dropped plays. */
export function buildCbbSharedFile<K extends CbbSharedKey>(saved: SavedCbb, key: K): CbbSharedFiles[K] {
  const games = gamesOf(saved);
  const builders: { [P in CbbSharedKey]: () => CbbSharedFiles[P] } = {
    shell: () => ({
      season: packShellSeason(games),
      records: clubRecords(
        games.map((game) => ({
          status: game.status,
          away: { id: game.away.team.id, score: game.away.score ?? null },
          home: { id: game.home.team.id, score: game.home.score ?? null },
        })),
      ),
      playerNights: [],
    }),
    search: () => ({ players: searchPlayers(saved), trends: [] }),
    season: () => packGames(games),
  };
  return builders[key]();
}
