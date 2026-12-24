/** The play fields a college tape needs before Game replay can count a shot. */
export interface CollegeTapePlay {
  type: string;
  text: string;
  shooting: boolean;
  scoreValue: number | null;
  pointsAttempted: number | null;
  names: string[];
}

/** True when the play type is a field-goal attempt. Free throws stay separate. */
export function isCbbFieldGoal(type: string): boolean {
  if (/Free Throw|MadeFreeThrow|FreeThrow/i.test(type)) return false;
  return /Shot|Layup|Dunk|Tip/i.test(type);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Names from the game's box that appear in the play text, in the order they
 * are written. A longer name wins over a shorter one that sits inside it.
 */
export function namesInPlayText(text: string, roster: readonly string[]): string[] {
  const taken: { start: number; end: number }[] = [];
  const hits: { name: string; start: number }[] = [];
  const names = [...new Set(roster.filter((name) => name.trim()))].sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const name of names) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, "gu");
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text))) {
      const start = match.index;
      const end = start + name.length;
      if (taken.some((span) => start < span.end && end > span.start)) continue;
      taken.push({ start, end });
      hits.push({ name, start });
    }
  }
  return hits.sort((a, b) => a.start - b.start).map((hit) => hit.name);
}

/**
 * Fill what a college tape left blank. Live GOAT plays save `shooting: false`
 * and empty names. The play type names a shot, and the box names the players
 * in the text. A play that already has those fields is left as saved.
 */
export function enrichCbbPlay<T extends CollegeTapePlay>(play: T, roster: readonly string[]): T {
  const shooting = play.shooting || isCbbFieldGoal(play.type);
  const names = play.names.length > 0 ? play.names : namesInPlayText(play.text, roster);
  const pointsAttempted =
    play.pointsAttempted ??
    (shooting ? (/\bthree\b/i.test(play.text) || play.scoreValue === 3 ? 3 : 2) : /Free Throw|MadeFreeThrow|FreeThrow/i.test(play.type) ? 1 : null);
  return { ...play, shooting, names, pointsAttempted };
}

export function enrichCbbPlays<T extends CollegeTapePlay>(plays: readonly T[], roster: readonly string[]): T[] {
  return plays.map((play) => enrichCbbPlay(play, roster));
}
