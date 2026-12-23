/** How long a loaded snapshot is reused before the revision row is read again. */
export const SNAPSHOT_FRESH_MS = 3000;

/** A slow revision read must not hold the page. The snapshot already loaded stays. */
export const REVISION_TIMEOUT_MS = 800;

/** A snapshot download that does not finish in this time is treated as missing. */
export const SNAPSHOT_DOWNLOAD_TIMEOUT_MS = 8000;

/** True when this isolate already checked the snapshot recently enough to skip the database. */
export function snapshotIsFresh(lastCheckedAt: number, now: number, ttlMs = SNAPSHOT_FRESH_MS): boolean {
  return lastCheckedAt > 0 && now - lastCheckedAt < ttlMs;
}

/**
 * A snapshot at or ahead of the live revision is current. A missing revision
 * is not treated as current. The caller keeps the snapshot already loaded
 * when the check timed out, and downloads only when the file names a newer
 * revision.
 */
export function snapshotCoversRevision(snapshotRevision: number, liveRevision: number | null): boolean {
  return liveRevision !== null && snapshotRevision >= liveRevision;
}

/** Resolve to null when `work` is slower than `ms`, or when it rejects. */
export async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([work.then((value) => value, () => null), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
