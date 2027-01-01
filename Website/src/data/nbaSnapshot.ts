import { gunzipSync, gzipSync } from "node:zlib";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SavedNba } from "./savedNba";

/** Private bucket the website reads. The service role writes it after each publish. */
export const NBA_SNAPSHOT_BUCKET = "nba-read";
export const NBA_SNAPSHOT_OBJECT = "snapshot.json.gz";
/** The revision of that snapshot, small enough that a page can read it without unpacking the save. */
export const NBA_REVISION_OBJECT = "revision.json";

const REQUIRED: (keyof SavedNba)[] = [
  "revision",
  "schedule",
  "lines",
  "bdlLines",
  "logs",
  "lineups",
  "injuries",
  "props",
  "zones",
  "averages",
  "advanced",
  "standings",
  "gameIds",
];

/** Gzip the reconstructed NBA snapshot the pages already know how to read. */
export function packNbaSnapshot(saved: SavedNba): Buffer {
  return gzipSync(Buffer.from(JSON.stringify(saved)), { level: 6 });
}

/** The snapshot inside a gzip payload, or null when the bytes are not a complete save. */
export function unpackNbaSnapshot(bytes: Uint8Array): SavedNba | null {
  try {
    const parsed = JSON.parse(gunzipSync(bytes).toString("utf8")) as Partial<SavedNba>;
    if (typeof parsed.revision !== "number") return null;
    for (const key of REQUIRED) {
      if (parsed[key] === undefined) return null;
    }
    if (!Array.isArray(parsed.schedule) || !Array.isArray(parsed.logs) || !Array.isArray(parsed.props)) return null;
    const listed = <T,>(rows: T[] | undefined): T[] => (Array.isArray(rows) ? rows : []);
    return { ...parsed, rosters: listed(parsed.rosters), tracking: listed(parsed.tracking), playTypes: listed(parsed.playTypes) } as SavedNba;
  } catch {
    return null;
  }
}

export async function ensureBucket(client: SupabaseClient): Promise<void> {
  const existing = await client.storage.getBucket(NBA_SNAPSHOT_BUCKET);
  if (existing.data) return;
  const created = await client.storage.createBucket(NBA_SNAPSHOT_BUCKET, { public: false, fileSizeLimit: 20_000_000 });
  if (created.error && !/already exists/i.test(created.error.message)) throw new Error(created.error.message);
}

/** The revision named in `revision.json`, or null when the bytes are not that file. */
export function parsePublishedRevision(text: string): number | null {
  try {
    const parsed = JSON.parse(text) as { revision?: unknown };
    return typeof parsed.revision === "number" && Number.isFinite(parsed.revision) ? parsed.revision : null;
  } catch {
    return null;
  }
}

/** Write the read snapshot the site loads in one request, then the revision file a page reads first. */
export async function writeNbaSnapshot(client: SupabaseClient, saved: SavedNba): Promise<void> {
  await ensureBucket(client);
  const body = packNbaSnapshot(saved);
  const uploaded = await client.storage.from(NBA_SNAPSHOT_BUCKET).upload(NBA_SNAPSHOT_OBJECT, body, {
    upsert: true,
    contentType: "application/gzip",
    cacheControl: "0",
  });
  if (uploaded.error) throw new Error(uploaded.error.message);
  const revision = await client.storage.from(NBA_SNAPSHOT_BUCKET).upload(NBA_REVISION_OBJECT, JSON.stringify({ revision: saved.revision }), {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
  if (revision.error) throw new Error(revision.error.message);
}

/** The published snapshot, or null when it has not been written yet. */
export async function readNbaSnapshot(client: SupabaseClient): Promise<SavedNba | null> {
  const downloaded = await client.storage.from(NBA_SNAPSHOT_BUCKET).download(NBA_SNAPSHOT_OBJECT);
  if (downloaded.error || !downloaded.data) return null;
  const bytes = new Uint8Array(await downloaded.data.arrayBuffer());
  return unpackNbaSnapshot(bytes);
}

/** The revision of the published snapshot, or null when that file has not been written yet. */
export async function readPublishedRevision(client: SupabaseClient): Promise<number | null> {
  const downloaded = await client.storage.from(NBA_SNAPSHOT_BUCKET).download(NBA_REVISION_OBJECT);
  if (downloaded.error || !downloaded.data) return null;
  return parsePublishedRevision(await downloaded.data.text());
}
