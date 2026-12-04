import { lastName, shortName } from "@/lib/format";

/**
 * A note belongs to a player when it contains their full name, or opens with
 * their last name, as in "Tatum +3.4% Usage boost".
 */
export function noteNamesPlayer(note: string, name: string): boolean {
  const text = note.toLowerCase();
  const full = name.trim().toLowerCase();
  if (full.length > 0 && text.includes(full)) return true;
  const last = lastName(name).toLowerCase();
  if (last.length < 3) return false;
  return text.startsWith(`${last} `) || text.startsWith(`${last}+`);
}

export interface BoostReading {
  /** One line for the duel, e.g. "KAT +3.8 Reb/G". */
  tag: string;
  /** The figure aimed at the named teammate. Null when the note names nobody on the roster. */
  arrow: string | null;
  /** The roster name the note points at. Null when it names nobody. */
  name: string | null;
}

/** Turns a stored impact note into the short duel tag and the injury-card arrow. */
export function readBoost(note: string, names: readonly string[]): BoostReading {
  const body = note.replace(/\s+boost$/i, "").trim();
  const name = namedIn(body, names);
  if (!name) return { tag: body, arrow: null, name: null };
  const figure = figureAfter(body, name);
  const tag = figure ? `${compactPrefix(body, name)} ${figure}` : compactPrefix(body, name);
  return { tag, name, arrow: figure ? `${figure} → ${shortName(name)}` : null };
}

function namedIn(body: string, names: readonly string[]): string | null {
  const text = body.toLowerCase();
  const full = names
    .map((name) => name.trim())
    .filter((name) => name.length > 0 && text.includes(name.toLowerCase()))
    .sort((a, b) => b.length - a.length);
  if (full[0]) return full[0];
  return names.find((name) => noteNamesPlayer(body, name)) ?? null;
}

function compactPrefix(body: string, name: string): string {
  if (!body.toLowerCase().includes(name.toLowerCase())) return lastName(name);
  const first = name.split(" ")[0] ?? "";
  if (!first.includes("-")) return lastName(name);
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function figureAfter(body: string, name: string): string {
  const text = body.toLowerCase();
  const fullAt = text.indexOf(name.toLowerCase());
  if (fullAt >= 0) return body.slice(fullAt + name.length).trim();
  const last = lastName(name);
  if (text.startsWith(`${last.toLowerCase()} `) || text.startsWith(`${last.toLowerCase()}+`)) return body.slice(last.length).trim();
  return "";
}
