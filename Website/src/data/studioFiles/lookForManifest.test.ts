import { describe, expect, it, vi } from "vitest";
import { parseStudioRevision, STUDIO_FILES_FORMAT, type StudioManifest, type StudioRevision } from "./format";
import { lookForManifest } from "./lookForManifest";

const small = (revision: number): StudioRevision => ({ format: STUDIO_FILES_FORMAT, revision, checked: { nights: {} } });
const full: StudioManifest = { format: STUDIO_FILES_FORMAT, revision: 6, files: {} };

function look(answer: () => Promise<StudioRevision | null>, behind = false) {
  const revision = vi.fn(answer);
  const manifest = vi.fn(async () => full);
  return { revision, manifest, found: lookForManifest({ held: 5, behind, revision, manifest }) };
}

describe("lookForManifest", () => {
  it("leaves the manifest alone when nothing newer was published", async () => {
    for (const revision of [5, 4]) {
      const { manifest, found } = look(async () => small(revision));
      expect(await found).toEqual({ revision: small(revision), manifest: null });
      expect(manifest).not.toHaveBeenCalled();
    }
  });

  it("reads the manifest for a newer save, and when the small file cannot be read", async () => {
    expect((await look(async () => small(6)).found).manifest).toBe(full);
    expect(await look(async () => null).found).toEqual({ revision: null, manifest: full });
  });

  it("reads both for a reader who is ahead, even when the small file fails", async () => {
    expect(await look(async () => small(5), true).found).toEqual({ revision: small(5), manifest: full });
    expect((await look(() => Promise.reject(new Error("late")), true).found).manifest).toBe(full);
  });

  it("passes on that Storage did not answer", async () => {
    await expect(look(() => Promise.reject(new Error("late"))).found).rejects.toThrow("late");
  });
});

describe("parseStudioRevision", () => {
  it("reads its own format, and nothing else", () => {
    expect(parseStudioRevision(JSON.stringify(small(3)))).toEqual(small(3));
    expect(parseStudioRevision(JSON.stringify({ format: STUDIO_FILES_FORMAT, revision: 3 }))?.checked).toBeNull();
    expect(parseStudioRevision(JSON.stringify({ ...small(3), format: 0 }))).toBeNull();
    expect(parseStudioRevision(JSON.stringify({ ...small(3), revision: "3" }))).toBeNull();
    expect(parseStudioRevision("<html>")).toBeNull();
  });
});
