import { decodeStudioFile } from "./format";

/** How long Storage gets, in milliseconds. */
export interface StorageWaits {
  /** A slow manifest must not hold a page. The last one stays, and the new one is kept when it lands. */
  manifest: number;
  /** The same wait for a page that refreshes because newer data was published. */
  behind: number;
  /** When a manifest check is given up. The page that started it stays open until then. */
  manifestLimit: number;
  /** How long a page waits for one file before it opens on the copy it has. */
  file: number;
  /** When a second request for a file starts beside a slow first one. */
  secondTry: number;
  /** When a download is given up. It runs on past `file`, so the next page finds it. */
  fileLimit: number;
}

const DEPLOYED: StorageWaits = { manifest: 800, behind: 2_500, manifestLimit: 4_000, file: 5_000, secondTry: 2_000, fileLimit: 15_000 };
/** A developer's machine is far from Storage, on a home connection, and compiles while it serves. */
const LOCAL: StorageWaits = { ...DEPLOYED, manifestLimit: 10_000, file: 10_000, secondTry: 4_000, fileLimit: 30_000 };

export function storageWaits(local: boolean): StorageWaits {
  return local ? LOCAL : DEPLOYED;
}

/** The shared cache keeps no entry for a file Storage did not give. */
export const MISSED_FILE_LIFE = { revalidate: 0, expire: 0 };

/**
 * Download one file, or null when Storage does not give it. A request that
 * fails or stalls gets one more beside it, and the first answer wins. This
 * never throws: an error inside a cached function is reported as a fault even
 * when the page has another copy to open on.
 */
export function patientDownload<T>(attempt: (signal: AbortSignal) => Promise<T>, waits: Pick<StorageWaits, "secondTry" | "fileLimit">): Promise<T | null> {
  return new Promise((resolve) => {
    const running = new Set<AbortController>();
    let started = 0;
    let done = false;
    const finish = (value: T | null) => {
      if (done) return;
      done = true;
      clearTimeout(second);
      clearTimeout(limit);
      for (const other of running) other.abort();
      resolve(value);
    };
    const start = () => {
      if (done || started === 2) return;
      started += 1;
      const stop = new AbortController();
      running.add(stop);
      Promise.resolve()
        .then(() => attempt(stop.signal))
        .then(
          (value) => {
            running.delete(stop);
            finish(value);
          },
          () => {
            running.delete(stop);
            start();
            if (running.size === 0) finish(null);
          },
        );
    };
    const second = setTimeout(start, waits.secondTry);
    const limit = setTimeout(() => finish(null), waits.fileLimit);
    start();
  });
}

/** Storage did not give a file in time. The page opens on another copy. */
export class FileUnavailable extends Error {}

const LATE = Symbol("late");

/** What `work` gives within `ms`, or LATE. A failure is passed on. */
async function within<T>(work: Promise<T>, ms: number): Promise<T | typeof LATE> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<typeof LATE>((resolve) => {
    timer = setTimeout(() => resolve(LATE), Math.max(0, ms));
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Decoded files kept in this server's memory. */
const MEMORY_LIMIT = 60;
/** Room for the shared cache around a download, so the download's own limit answers first. */
const CACHE_ROOM_MS = 2_000;

/**
 * Reads files by name: from memory, from the copy this deploy carries, then
 * from Storage. Readers of one file share one download, and a download that
 * outlasts its reader is kept for the next.
 */
export function studioFileReader({ label, packed, download, shared, waits }: {
  label: string;
  packed: (hash: string) => Uint8Array | null;
  download: (hash: string) => Promise<Uint8Array | null>;
  /** The same download through the shared cache, as base64. Null reads straight from Storage. */
  shared: ((hash: string) => Promise<string | null>) | null;
  waits: Pick<StorageWaits, "file" | "fileLimit">;
}): <T>(hash: string) => Promise<T> {
  const memory = new Map<string, unknown>();
  const loading = new Map<string, { work: Promise<unknown>; until: number }>();

  const keep = (hash: string, value: unknown) => {
    memory.delete(hash);
    memory.set(hash, value);
    const oldest = memory.keys().next();
    if (memory.size > MEMORY_LIMIT && !oldest.done) memory.delete(oldest.value);
    return value;
  };

  const stored = async (hash: string): Promise<Uint8Array | null> => {
    if (!shared) return download(hash);
    const file = await shared(hash);
    return file === null ? null : Buffer.from(file, "base64");
  };

  const load = (hash: string) => {
    const running = loading.get(hash);
    if (running) return running;
    const work = within(stored(hash), waits.fileLimit + CACHE_ROOM_MS)
      .then((bytes) => {
        if (!bytes || bytes === LATE) throw new FileUnavailable(`${label} ${hash} did not download.`);
        return keep(hash, decodeStudioFile(bytes));
      })
      .finally(() => loading.delete(hash));
    // Nobody may be waiting any more when it fails.
    work.catch(() => undefined);
    const entry = { work, until: Date.now() + waits.file };
    loading.set(hash, entry);
    return entry;
  };

  return async <T>(hash: string): Promise<T> => {
    const held = memory.get(hash);
    if (held !== undefined) return keep(hash, held) as T;
    const own = packed(hash);
    if (own) return keep(hash, decodeStudioFile(own)) as T;
    const { work, until } = load(hash);
    const value = await within(work, until - Date.now());
    if (value === LATE) throw new FileUnavailable(`${label} ${hash} is still downloading.`);
    return value as T;
  };
}

/** How long one missing file goes without a second warning. A page reads some files many times. */
const QUIET_MS = 30_000;
const warned = new Map<string, number>();

/** The first of these files that can be read, or null when none can. */
export async function firstOfFiles<T>(label: string, key: string, names: readonly string[], read: (name: string) => Promise<T>): Promise<T | null> {
  for (const name of names) {
    try {
      return await read(name);
    } catch (error) {
      if (!(error instanceof FileUnavailable)) {
        console.error(`${label} ${key} (${name}) was not readable.`, error);
        continue;
      }
      const now = Date.now();
      if (now - (warned.get(name) ?? -Infinity) < QUIET_MS) continue;
      if (warned.size >= MEMORY_LIMIT) warned.clear();
      warned.set(name, now);
      console.warn(`${label} ${key} was not ready. ${error.message} Opening another copy.`);
    }
  }
  return null;
}
