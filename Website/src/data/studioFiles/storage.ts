import type { SupabaseClient } from "@supabase/supabase-js";
import { NBA_SNAPSHOT_BUCKET } from "../nbaSnapshot";
import { parseStudioManifest, parseStudioRevision, type EncodedFile, type StudioManifest, type StudioRevision } from "./format";

const FOLDER = "studio";
const MANIFEST = `${FOLDER}/manifest.json`;
const REVISION = `${FOLDER}/revision.json`;
const FILES = `${FOLDER}/files`;

function bucket(client: SupabaseClient, name = NBA_SNAPSHOT_BUCKET) {
  return client.storage.from(name);
}

/** Null when Storage answers with no manifest, or one in another format. Throws when it does not answer. */
export async function downloadManifest(client: SupabaseClient, signal?: AbortSignal, bucketName = NBA_SNAPSHOT_BUCKET): Promise<StudioManifest | null> {
  const { data, error } = await bucket(client, bucketName).download(MANIFEST, undefined, { signal });
  if (error || !data) throw new Error(error?.message ?? "The Studio manifest did not download.");
  return parseStudioManifest(await data.text());
}

/** Null when the file is missing or cannot be read. Throws only when the wait was called off. */
export async function downloadRevision(client: SupabaseClient, signal?: AbortSignal, bucketName = NBA_SNAPSHOT_BUCKET): Promise<StudioRevision | null> {
  const { data } = await bucket(client, bucketName).download(REVISION, undefined, { signal });
  signal?.throwIfAborted();
  return data ? parseStudioRevision(await data.text()) : null;
}

export async function downloadStudioFile(client: SupabaseClient, hash: string, signal?: AbortSignal, bucketName = NBA_SNAPSHOT_BUCKET): Promise<Uint8Array> {
  const { data, error } = await bucket(client, bucketName).download(`${FILES}/${hash}`, undefined, { signal });
  if (error || !data) throw new Error(error?.message ?? `Studio file ${hash} did not download.`);
  return new Uint8Array(await data.arrayBuffer());
}

export async function uploadStudioFile(client: SupabaseClient, file: EncodedFile, bucketName = NBA_SNAPSHOT_BUCKET): Promise<void> {
  const { error } = await bucket(client, bucketName).upload(`${FILES}/${file.hash}`, file.body, { upsert: true, contentType: "application/gzip", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
}

/** The manifest goes last. Until it is written, pages keep reading the files the previous one names. */
export async function uploadManifest(client: SupabaseClient, manifest: StudioManifest, bucketName = NBA_SNAPSHOT_BUCKET): Promise<void> {
  const { error } = await bucket(client, bucketName).upload(MANIFEST, JSON.stringify(manifest), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw new Error(error.message);
}

/** After the manifest, so a page that reads a new revision here finds the files it names. */
export async function uploadRevision(client: SupabaseClient, revision: StudioRevision, bucketName = NBA_SNAPSHOT_BUCKET): Promise<void> {
  const { error } = await bucket(client, bucketName).upload(REVISION, JSON.stringify(revision), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw new Error(error.message);
}

const LIST_PAGE = 1000;

/** Every stored file's name, with when it was last written. */
export async function listStudioFiles(client: SupabaseClient): Promise<{ hash: string; savedAt: number }[]> {
  const files: { hash: string; savedAt: number }[] = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const { data, error } = await bucket(client).list(FILES, { limit: LIST_PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error || !data) throw new Error(error?.message ?? "The Studio files could not be listed.");
    for (const entry of data) files.push({ hash: entry.name, savedAt: Date.parse(entry.updated_at ?? entry.created_at ?? "") });
    if (data.length < LIST_PAGE) return files;
  }
}

export async function removeStudioFiles(client: SupabaseClient, hashes: readonly string[]): Promise<void> {
  for (let index = 0; index < hashes.length; index += LIST_PAGE) {
    const { error } = await bucket(client).remove(hashes.slice(index, index + LIST_PAGE).map((hash) => `${FILES}/${hash}`));
    if (error) throw new Error(error.message);
  }
}
