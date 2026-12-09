import { finishRecording, RECORDING, startRecording } from "./knownIssues";

/** Playwright's global setup: a recording starts from nothing. */
export default function setup(): () => void {
  if (RECORDING) startRecording();
  // The returned function is Playwright's teardown: once every case has run, the recorded ones go into the list.
  return () => {
    if (RECORDING) finishRecording();
  };
}
