import type { StudioManifest, StudioRevision } from "./format";

/**
 * Read the small revision file, and the manifest only when that names a later
 * save than the one held. A small file that is missing or broken means the
 * manifest is read as well. A reader who has seen newer data than this server
 * holds does not wait for the one to ask for the other: both are read at once.
 */
export async function lookForManifest({ held, behind, revision, manifest }: {
  held: number;
  behind: boolean;
  revision: () => Promise<StudioRevision | null>;
  manifest: () => Promise<StudioManifest | null>;
}): Promise<{ revision: StudioRevision | null; manifest: StudioManifest | null }> {
  if (behind) {
    const [small, full] = await Promise.all([revision().catch(() => null), manifest()]);
    return { revision: small, manifest: full };
  }
  const small = await revision();
  return { revision: small, manifest: small && small.revision <= held ? null : await manifest() };
}
