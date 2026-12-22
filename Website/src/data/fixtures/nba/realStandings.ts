/** One club's saved standing. A record the vendor did not post stays null. */
export interface SavedStanding {
  abbr: string;
  conference: "East" | "West";
  conferenceRank: number | null;
  wins: number | null;
  losses: number | null;
  home: { wins: number; losses: number } | null;
  road: { wins: number; losses: number } | null;
  season: number;
}

const RECORD = /^(\d+)-(\d+)$/;

/** A vendor record such as "12-8". Anything else is missing. */
export function parseStandingRecord(value: unknown): { wins: number; losses: number } | null {
  if (typeof value !== "string") return null;
  const match = RECORD.exec(value.trim());
  if (!match) return null;
  return { wins: Number(match[1]), losses: Number(match[2]) };
}

function whole(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function rankOf(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 ? value : null;
}

function conferenceOf(value: unknown): "East" | "West" | null {
  return value === "East" || value === "West" ? value : null;
}

/**
 * The saved rows from one standings response.
 * A row with no team abbreviation or conference is left out.
 */
export function savedStandingsFromResponse(payload: unknown, season: number): SavedStanding[] {
  if (!payload || typeof payload !== "object" || !("data" in payload) || !Array.isArray(payload.data)) return [];
  const rows: SavedStanding[] = [];
  const seen = new Set<string>();
  for (const entry of payload.data) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const team = row.team && typeof row.team === "object" ? (row.team as Record<string, unknown>) : null;
    const abbr = typeof team?.abbreviation === "string" ? team.abbreviation.trim().toUpperCase() : "";
    const conference = conferenceOf(team?.conference);
    if (!abbr || !conference || seen.has(abbr)) continue;
    seen.add(abbr);
    rows.push({
      abbr,
      conference,
      conferenceRank: rankOf(row.conference_rank),
      wins: whole(row.wins),
      losses: whole(row.losses),
      home: parseStandingRecord(row.home_record),
      road: parseStandingRecord(row.road_record),
      season: typeof row.season === "number" && Number.isInteger(row.season) ? row.season : season,
    });
  }
  return rows.sort((a, b) => a.abbr.localeCompare(b.abbr));
}

/**
 * Conference rank from the saved records, used only when the standings
 * endpoint is closed. Higher winning percentage first, then more wins.
 */
export function rankSavedStandings(rows: readonly SavedStanding[]): SavedStanding[] {
  const ranked = rows.map((row) => ({ ...row }));
  for (const conference of ["East", "West"] as const) {
    const group = ranked
      .filter((row) => row.conference === conference && row.wins !== null && row.losses !== null)
      .sort((a, b) => {
        const aGames = a.wins! + a.losses!;
        const bGames = b.wins! + b.losses!;
        const aPct = aGames === 0 ? -1 : a.wins! / aGames;
        const bPct = bGames === 0 ? -1 : b.wins! / bGames;
        return bPct - aPct || b.wins! - a.wins! || a.abbr.localeCompare(b.abbr);
      });
    group.forEach((row, index) => {
      row.conferenceRank = index + 1;
    });
  }
  return ranked.sort((a, b) => a.abbr.localeCompare(b.abbr));
}
