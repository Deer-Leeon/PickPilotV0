import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("../supabaseClient.ts", () => ({ supabaseWriter: () => ({}), setDataRevision: async () => undefined }));
vi.mock("../updaterLock.ts", () => ({ updaterHoldsLock: async () => true }));
vi.mock("../savedNba.ts", () => ({ ensureSavedNbaFromFiles: () => ({}) }));
vi.mock("../nbaSnapshot.ts", () => ({ ensureBucket: async () => undefined, writeNbaSnapshot: async () => undefined }));
vi.mock("./build.ts", () => ({ readNbaPlayTapes: () => [], studioNights: () => ["2026-12-31"] }));
vi.mock("./collect.ts", () => ({ collectLive: () => ({}), collectShared: () => ({}), collectTapes: () => ({}), collectNight: () => ({ "night/2026-12-31": "abc" }) }));
vi.mock("./publish.ts", async (original) => ({ ...(await original<typeof import("./publish")>()), publishInputs: () => ({ plays: "", nights: {}, current: "" }), nbaPlaysDigest: () => "" }));
vi.mock("./storage.ts", () => ({
  listStudioFiles: async () => { throw new Error("No answer in 30s."); },
  removeStudioFiles: async () => undefined,
  uploadManifest: async () => undefined,
  uploadRevision: async () => undefined,
  uploadStudioFile: async () => undefined,
}));

afterEach(() => vi.unstubAllEnvs());

it("counts a full pass as done when only the clearing of old files failed", async () => {
  const dir = mkdtempSync(join(tmpdir(), "publish-run-"));
  vi.stubEnv("PICKPILOT_DATA", dir);
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  const { publishStudioFiles } = await import("./publishRun");
  expect(await publishStudioFiles({ full: true, holder: "me" })).toBe(0);
  const state = JSON.parse(readFileSync(join(dir, "balldontlie/studio-publish.json"), "utf8")) as { fullAt: number; manifest: unknown };
  expect(state.fullAt).toBeGreaterThan(0);
  expect(state.manifest).not.toBeNull();
});
