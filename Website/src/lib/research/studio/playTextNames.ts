function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Names from the game's roster that appear in the play text, in the order they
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
