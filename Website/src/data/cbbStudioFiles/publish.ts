/** Kept on the machine that publishes college Studio files. */
export interface CbbPublishState {
  snapshotAt?: number;
  revision?: number;
  files?: Record<string, string>;
  /** Files Storage has, so a stopped upload carries on where it was. */
  uploaded: string[];
}

export const NEW_CBB_PUBLISH_STATE: CbbPublishState = { uploaded: [] };

function hashes(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((hash): hash is string => typeof hash === "string" && hash.length > 0) : [];
}

function fileMap(value: unknown): Record<string, string> | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const files: Record<string, string> = {};
  for (const [key, hash] of Object.entries(value)) {
    if (typeof hash === "string" && hash.length > 0) files[key] = hash;
  }
  return files;
}

/**
 * Old saves named only the last published files. Those hashes are already in
 * Storage, so the first run after this change does not upload them again.
 */
export function parseCbbPublishState(text: string): CbbPublishState {
  try {
    const parsed = JSON.parse(text) as { snapshotAt?: unknown; revision?: unknown; files?: unknown; uploaded?: unknown } | null;
    if (typeof parsed !== "object" || parsed === null) return NEW_CBB_PUBLISH_STATE;
    const files = fileMap(parsed.files);
    const uploaded = Array.isArray(parsed.uploaded) ? hashes(parsed.uploaded) : files ? [...new Set(Object.values(files))] : [];
    return {
      snapshotAt: typeof parsed.snapshotAt === "number" && Number.isFinite(parsed.snapshotAt) ? parsed.snapshotAt : undefined,
      revision: typeof parsed.revision === "number" && Number.isFinite(parsed.revision) ? parsed.revision : undefined,
      files,
      uploaded,
    };
  } catch {
    return NEW_CBB_PUBLISH_STATE;
  }
}

export function sameCbbFiles(have: Record<string, string> | undefined, next: Record<string, string>): boolean {
  if (!have) return false;
  const keys = new Set([...Object.keys(have), ...Object.keys(next)]);
  return [...keys].every((key) => have[key] === next[key]);
}

/** Built files Storage does not have yet. The same hash is uploaded once. */
export function cbbFilesToUpload<T extends { hash: string }>(built: readonly T[], uploaded: Iterable<string>): T[] {
  const have = uploaded instanceof Set ? uploaded : new Set(uploaded);
  const waiting = new Map<string, T>();
  for (const file of built) {
    if (!have.has(file.hash)) waiting.set(file.hash, file);
  }
  return [...waiting.values()];
}

/** A hash Storage has accepted. Kept even when a later file fails. */
export function rememberCbbUpload(uploaded: readonly string[], hash: string): string[] {
  return uploaded.includes(hash) ? [...uploaded] : [...uploaded, hash];
}
