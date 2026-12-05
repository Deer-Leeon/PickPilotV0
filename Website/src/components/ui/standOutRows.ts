import type { StandOut } from "@/lib/research/standOuts/standOut";

/** How a row is drawn. "enter" is the first arrival. "arrive" is added later. "leave" is closing up. */
export type StandOutMotion = "enter" | "arrive" | "stay" | "leave";

export interface StandOutRowState {
  item: StandOut;
  motion: StandOutMotion;
}

/** How long a removed row takes to close up. The list drops it after this. */
export const STAND_OUT_LEAVE_MS = 200;

/**
 * The next list placed over the one on screen.
 *
 * A finding that is still there keeps its row, so a filter does not play the
 * list again. Its words update in place. A new finding is inserted where it
 * belongs, and one that dropped out stays in its spot until it has closed up.
 * Rows that remain keep their order.
 */
export function settleStandOutRows(previous: readonly StandOutRowState[], next: readonly StandOut[]): StandOutRowState[] {
  return [...place(ofTone(previous, "good"), next.filter((item) => item.tone === "good")), ...place(ofTone(previous, "bad"), next.filter((item) => item.tone === "bad"))];
}

/** True when two lists would read the same, so a new array from a render can be ignored. */
export function standOutSignature(items: readonly StandOut[]): string {
  return items.map((item) => [item.id, item.tone, item.subject, item.figure ?? "", item.text, item.href ?? "", item.targets.join(",")].join("\t")).join("\n");
}

/** True when two settlements would draw the same rows, so a render can be skipped. */
export function sameStandOutRows(left: readonly StandOutRowState[], right: readonly StandOutRowState[]): boolean {
  return left.length === right.length && left.every((row, index) => row.motion === right[index]?.motion && row.item === right[index]?.item);
}

function ofTone(rows: readonly StandOutRowState[], tone: StandOut["tone"]): StandOutRowState[] {
  return rows.filter((row) => row.item.tone === tone);
}

function place(previous: readonly StandOutRowState[], next: readonly StandOut[]): StandOutRowState[] {
  const nextById = new Map(next.map((item) => [item.id, item]));
  const result: StandOutRowState[] = [];
  const used = new Set<string>();

  for (const row of previous) {
    const updated = nextById.get(row.item.id);
    if (!updated) {
      result.push(row.motion === "leave" ? row : { item: row.item, motion: "leave" });
      continue;
    }
    used.add(row.item.id);
    if (row.motion === "leave") {
      result.push({ item: updated, motion: "stay" });
      continue;
    }
    result.push(sameFinding(row.item, updated) ? row : { item: updated, motion: "stay" });
  }

  for (let index = 0; index < next.length; index += 1) {
    const item = next[index];
    if (!item || used.has(item.id)) continue;
    result.splice(indexAmong(result, index), 0, { item, motion: "arrive" });
  }
  return result;
}

/** Where a new finding sits. A row that is closing up keeps its spot, and the new one follows it. */
function indexAmong(rows: readonly StandOutRowState[], nextIndex: number): number {
  let seen = 0;
  for (let index = 0; index < rows.length; index += 1) {
    if (seen === nextIndex && rows[index]?.motion !== "leave") return index;
    if (rows[index]?.motion !== "leave") seen += 1;
  }
  return rows.length;
}

function sameFinding(left: StandOut, right: StandOut): boolean {
  return (
    left.tone === right.tone &&
    left.subject === right.subject &&
    left.figure === right.figure &&
    left.text === right.text &&
    left.href === right.href &&
    left.targets.join("\0") === right.targets.join("\0")
  );
}
