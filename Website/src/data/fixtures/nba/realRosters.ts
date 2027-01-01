import { nbaAbbr } from "./realGoat";

/** One player on a club's saved active roster. */
export interface SavedRosterPlayer {
  playerId: number;
  name: string;
  team: string;
  position: string;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function whole(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

/**
 * The saved rows from one or more active-player pages.
 * A row with no id, name or club is left out. The last page wins for a repeated id.
 */
export function savedRostersFromPages(pages: readonly unknown[]): SavedRosterPlayer[] {
  const byId = new Map<number, SavedRosterPlayer>();
  for (const page of pages) {
    if (!page || typeof page !== "object" || !("data" in page) || !Array.isArray(page.data)) continue;
    for (const row of page.data) {
      if (!row || typeof row !== "object") continue;
      const player = row as { id?: unknown; first_name?: unknown; last_name?: unknown; position?: unknown; team?: { abbreviation?: unknown } };
      const playerId = whole(player.id);
      const name = `${text(player.first_name)} ${text(player.last_name)}`.trim();
      const team = nbaAbbr(player.team?.abbreviation);
      if (playerId === null || name === "" || team === null) continue;
      byId.set(playerId, { playerId, name, team, position: text(player.position) });
    }
  }
  return [...byId.values()].sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name) || a.playerId - b.playerId);
}
