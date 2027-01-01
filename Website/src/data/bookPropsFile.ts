import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { groupBookProps, type SavedBookProps } from "./bookProps.ts";
import { mergePrices, propGame } from "./closingPrices.ts";
import { balldontlieDir } from "./dataPaths.ts";
import type { SavedProp } from "./fixtures/nba/realGoatFeeds";

/** One file a night, beside the updater's own pages. Every book's props would not fit the NBA snapshot. */
const defaultDir = () => resolve(balldontlieDir(), "prop-books");

function readText(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return null;
  }
}

/** Every book's props saved for one night. */
export function readBookProps(date: string, dir = defaultDir()): SavedBookProps[] {
  const text = readText(resolve(dir, `${date}.json`));
  return text === null ? [] : (JSON.parse(text) as SavedBookProps[]);
}

/** Saves these offers in place of the same games' old ones, on the terms `mergePrices` sets. */
export function saveBookProps(offers: readonly SavedProp[], started: ReadonlySet<string>, dir = defaultDir()): void {
  const nights = new Map<string, SavedBookProps[]>();
  for (const game of groupBookProps(offers)) nights.set(game.date, [...(nights.get(game.date) ?? []), game]);
  if (nights.size === 0) return;
  mkdirSync(dir, { recursive: true });
  for (const [date, fresh] of nights) {
    const path = resolve(dir, `${date}.json`);
    const before = readText(path);
    const saved = before === null ? [] : (JSON.parse(before) as SavedBookProps[]);
    const next = mergePrices(saved, fresh, propGame, started).sort((a, b) => a.vendorGameId - b.vendorGameId);
    if (next.length === 0) continue;
    const text = `${JSON.stringify(next)}\n`;
    if (text === before) continue;
    writeFileSync(`${path}.part`, text);
    renameSync(`${path}.part`, path);
  }
}
