import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Every case's known problems, by project (`phone-360`), then case name. */
export type KnownIssues = Record<string, Record<string, string[]>>;

export const KNOWN_ISSUES_FILE = path.join(__dirname, "known-issues.json");
/** Where each recorded case leaves its problems until the run ends and they are merged into the file. */
const RECORD_DIR = path.join(__dirname, "../../test-results/phone-record");
export const SCREENSHOT_DIR = path.join(__dirname, "../../docs/phone-baseline");

export const RECORDING = process.env.PHONE_RECORD === "1";

/**
 * A problem without the figures in its closing parentheses (sizes, pixel
 * counts), so the same problem keeps the same key when a box moves a pixel.
 */
export function issueKey(issue: string): string {
  return issue.replace(/\s*\([^()]*\)$/, "").trim();
}

/** From this many elements, one problem shared by the same kind of element (every row of a list) is one entry. */
const REPEATED = 3;

/**
 * The distinct keys of a case's problems, sorted. A problem on three or more
 * elements of the same kind, told apart only by their text, becomes one
 * entry for that kind ("small tap: a.group.flex on 3 or more elements"), so
 * the list names components rather than every row they draw.
 */
export function issueKeys(issues: readonly string[]): string[] {
  const groups = new Map<string, Set<string>>();
  for (const key of issues.map(issueKey)) {
    const kind = key.replace(/ "[\s\S]*"$/, "");
    groups.set(kind, (groups.get(kind) ?? new Set()).add(key));
  }
  return [...groups].flatMap(([kind, keys]) => (keys.size >= REPEATED ? [`${kind} on ${REPEATED} or more elements`] : [...keys])).sort();
}

/** What the run found that is not on the list, and what the list has that the run no longer finds. */
export function compareIssues(found: readonly string[], known: readonly string[]): { added: string[]; fixed: string[] } {
  return {
    added: found.filter((key) => !known.includes(key)),
    fixed: known.filter((key) => !found.includes(key)),
  };
}

export function readKnownIssues(): KnownIssues {
  try {
    return JSON.parse(readFileSync(KNOWN_ISSUES_FILE, "utf8")) as KnownIssues;
  } catch {
    return {};
  }
}

export function knownFor(project: string, caseName: string): string[] {
  return readKnownIssues()[project]?.[caseName] ?? [];
}

/** Clears what an earlier recording left behind. Run before a recording starts. */
export function startRecording(): void {
  rmSync(RECORD_DIR, { recursive: true, force: true });
}

/** Keeps one case's problems for `finishRecording`. Each test runs in its own worker, so each writes its own file. */
export function recordCase(project: string, caseName: string, keys: readonly string[]): void {
  mkdirSync(RECORD_DIR, { recursive: true });
  const file = path.join(RECORD_DIR, `${project}--${encodeURIComponent(caseName)}.json`);
  writeFileSync(file, JSON.stringify({ project, caseName, keys }));
}

/**
 * Merges the recorded cases into `known-issues.json`. A case that was not
 * recorded (filtered out, or its setup failed) keeps its old entry. A case
 * with no problems has no entry.
 */
export function finishRecording(): void {
  let files: string[];
  try {
    files = readdirSync(RECORD_DIR);
  } catch {
    return;
  }
  const known = readKnownIssues();
  for (const file of files) {
    const { project, caseName, keys } = JSON.parse(readFileSync(path.join(RECORD_DIR, file), "utf8")) as {
      project: string;
      caseName: string;
      keys: string[];
    };
    known[project] ??= {};
    if (keys.length) known[project][caseName] = keys;
    else delete known[project][caseName];
  }
  const sorted: KnownIssues = {};
  for (const project of Object.keys(known).sort()) {
    const cases = known[project];
    sorted[project] = Object.fromEntries(Object.keys(cases).sort().map((name) => [name, cases[name]]));
  }
  writeFileSync(KNOWN_ISSUES_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
}
