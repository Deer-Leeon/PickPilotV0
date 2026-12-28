import { describe, expect, it } from "vitest";
import { cbbFilesToUpload, parseCbbPublishState, rememberCbbUpload, sameCbbFiles } from "./publish";

describe("college publish state", () => {
  it("treats the last published hashes as already uploaded when the old save has no list", () => {
    expect(parseCbbPublishState(JSON.stringify({ revision: 4, files: { shell: "aaa", season: "bbb", "club/1": "aaa" } }))).toEqual({
      snapshotAt: undefined,
      revision: 4,
      files: { shell: "aaa", season: "bbb", "club/1": "aaa" },
      uploaded: ["aaa", "bbb"],
    });
  });

  it("keeps an uploaded list from a stopped run", () => {
    expect(parseCbbPublishState(JSON.stringify({ files: { shell: "old" }, uploaded: ["old", "new"] })).uploaded).toEqual(["old", "new"]);
  });

  it("starts empty when the save cannot be read", () => {
    expect(parseCbbPublishState("not json")).toEqual({ uploaded: [] });
  });
});

describe("college files to upload", () => {
  it("is only the hashes Storage does not have", () => {
    const built = [{ hash: "keep" }, { hash: "fresh" }, { hash: "fresh" }];
    expect(cbbFilesToUpload(built, ["keep"]).map((file) => file.hash)).toEqual(["fresh"]);
  });

  it("is every hash the first time", () => {
    expect(cbbFilesToUpload([{ hash: "a" }, { hash: "b" }], []).map((file) => file.hash)).toEqual(["a", "b"]);
  });

  it("keeps hashes already uploaded when a later file fails", () => {
    expect(rememberCbbUpload(["keep"], "fresh")).toEqual(["keep", "fresh"]);
    expect(rememberCbbUpload(["keep", "fresh"], "fresh")).toEqual(["keep", "fresh"]);
  });

  it("sees when every published hash is unchanged", () => {
    expect(sameCbbFiles({ shell: "a" }, { shell: "a" })).toBe(true);
    expect(sameCbbFiles({ shell: "a" }, { shell: "b" })).toBe(false);
    expect(sameCbbFiles(undefined, { shell: "a" })).toBe(false);
  });
});
