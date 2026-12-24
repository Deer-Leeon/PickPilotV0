import { encodeStudioFile, type EncodedFile } from "../studioFiles/format";
import type { SavedCbb } from "../savedCbbLoad";
import { buildCbbSharedFile, CBB_SHARED_KEYS } from "./build";

/** The league-wide college files' names. */
export function collectCbbShared(saved: SavedCbb, sink: (file: EncodedFile) => void): Record<string, string> {
  const files: Record<string, string> = {};
  for (const key of CBB_SHARED_KEYS) {
    const file = encodeStudioFile(buildCbbSharedFile(saved, key));
    sink(file);
    files[key] = file.hash;
  }
  return files;
}
