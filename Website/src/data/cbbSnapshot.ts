import { gunzipSync, gzipSync } from "node:zlib";
import type { SupabaseClient } from "@supabase/supabase-js";
import { uniqueSavedCbbGames } from "./fixtures/cbb/savedCbb";
import { uniqueSavedCbbIds } from "./fixtures/cbb/savedCbbGoat";
import type { SavedCbb } from "./savedCbbLoad";
import { parsePublishedRevision } from "./nbaSnapshot";

/** Private bucket the website reads for college. The service role writes it after each publish. */
export const CBB_SNAPSHOT_BUCKET = "cbb-read";
export const CBB_SNAPSHOT_OBJECT = "snapshot.json.gz";
export const CBB_REVISION_OBJECT = "revision.json";

const REQUIRED: (keyof SavedCbb)[] = ["revision", "clubs", "teams", "games", "logs", "standings", "polls", "odds", "openingOdds", "plays", "teamIds", "gameIds", "playerIds"];

/** Gzip the reconstructed college snapshot the pages already know how to read. */
export function packCbbSnapshot(saved: SavedCbb): Buffer {
  return gzipSync(Buffer.from(JSON.stringify(saved)), { level: 6 });
}

/** The snapshot inside a gzip payload, or null when the bytes are not a complete save. */
export function unpackCbbSnapshot(bytes: Uint8Array): SavedCbb | null {
  try {
    const parsed = JSON.parse(gunzipSync(bytes).toString("utf8")) as Partial<SavedCbb>;
    if (typeof parsed.revision !== "number") return null;
    for (const key of REQUIRED) {
      if (parsed[key] === undefined) return null;
    }
    if (!Array.isArray(parsed.teams) || !Array.isArray(parsed.games) || !Array.isArray(parsed.logs)) return null;
    const saved = parsed as SavedCbb;
    const games = uniqueSavedCbbGames(saved.games);
    const ids = new Set(games.map((game) => game.id));
    return {
      ...saved,
      games,
      gameIds: uniqueSavedCbbIds(saved.gameIds).filter((row) => ids.has(row.id)),
      props: Array.isArray(saved.props) ? saved.props : [],
    };
  } catch {
    return null;
  }
}

export async function ensureCbbBucket(client: SupabaseClient): Promise<void> {
  const existing = await client.storage.getBucket(CBB_SNAPSHOT_BUCKET);
  if (existing.data) return;
  const created = await client.storage.createBucket(CBB_SNAPSHOT_BUCKET, { public: false, fileSizeLimit: 50_000_000 });
  if (created.error && !/already exists/i.test(created.error.message)) throw new Error(created.error.message);
}

/** Write the read snapshot the site loads in one request, then the revision file a page reads first. */
export async function writeCbbSnapshot(client: SupabaseClient, saved: SavedCbb): Promise<void> {
  await ensureCbbBucket(client);
  const body = packCbbSnapshot(saved);
  const uploaded = await client.storage.from(CBB_SNAPSHOT_BUCKET).upload(CBB_SNAPSHOT_OBJECT, body, {
    upsert: true,
    contentType: "application/gzip",
    cacheControl: "0",
  });
  if (uploaded.error) throw new Error(uploaded.error.message);
  const revision = await client.storage.from(CBB_SNAPSHOT_BUCKET).upload(CBB_REVISION_OBJECT, JSON.stringify({ revision: saved.revision }), {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
  if (revision.error) throw new Error(revision.error.message);
}

/** The published snapshot, or null when it has not been written yet. */
export async function readCbbSnapshot(client: SupabaseClient): Promise<SavedCbb | null> {
  const downloaded = await client.storage.from(CBB_SNAPSHOT_BUCKET).download(CBB_SNAPSHOT_OBJECT);
  if (downloaded.error || !downloaded.data) return null;
  const bytes = new Uint8Array(await downloaded.data.arrayBuffer());
  return unpackCbbSnapshot(bytes);
}

/** The revision of the published snapshot, or null when that file has not been written yet. */
export async function readCbbPublishedRevision(client: SupabaseClient): Promise<number | null> {
  const downloaded = await client.storage.from(CBB_SNAPSHOT_BUCKET).download(CBB_REVISION_OBJECT);
  if (downloaded.error || !downloaded.data) return null;
  return parsePublishedRevision(await downloaded.data.text());
}
