import { encodeStudioFile, type EncodedFile } from "../studioFiles/format";
import { savedCbbForStudio, type SavedCbb } from "../savedCbbLoad";
import {
  buildCbbClubFile,
  buildCbbGameTape,
  buildCbbLeadersFile,
  buildCbbPropsFile,
  buildCbbSharedFile,
  CBB_SHARED_KEYS,
  cbbClubIds,
  cbbClubKey,
  cbbGameKey,
  cbbGameTapeKeys,
  cbbLeadersKey,
  cbbPropsKey,
  cbbSlateNights,
} from "./build";

/**
 * Every college Studio file. Shell, search and season are built from a save
 * that has dropped plays. Polls, club-game totals, club boxes and game tapes
 * come from the full save.
 */
export function collectCbbShared(saved: SavedCbb, sink: (file: EncodedFile) => void): Record<string, string> {
  const studio = savedCbbForStudio(saved);
  const files: Record<string, string> = {};
  const put = (key: string, value: unknown) => {
    const file = encodeStudioFile(value);
    sink(file);
    files[key] = file.hash;
  };
  for (const key of CBB_SHARED_KEYS) {
    put(key, buildCbbSharedFile(key === "polls" || key === "club-totals" ? saved : studio, key));
  }
  for (const teamId of cbbClubIds(saved)) {
    const club = buildCbbClubFile(saved, teamId);
    if (club) put(cbbClubKey(teamId), club);
  }
  for (const { date, gameId } of cbbGameTapeKeys(saved)) {
    const tape = buildCbbGameTape(saved, date, gameId);
    if (tape) put(cbbGameKey(date, gameId), tape);
  }
  for (const date of cbbSlateNights(saved)) {
    put(cbbPropsKey(date), buildCbbPropsFile(saved, date));
    put(cbbLeadersKey(date), buildCbbLeadersFile(saved, date));
  }
  return files;
}
