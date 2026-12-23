import type { DataChecks } from "@/data/dataChecks";
import type { Game } from "@/data/types";
import { easternSlateDay } from "./slateDate";

export type AgeKind = "odds" | "props" | "injuries";

/** How long tonight's prices can go without being confirmed before the page warns. */
export const PRICE_WARN_MIN = 15;
/** The next night is checked about every half hour, so its warning comes later. */
export const NEXT_NIGHT_WARN_MIN = 90;
export const INJURY_WARN_MIN = 30;

export interface DataAgeLine {
  text: string;
  /** The reader should look elsewhere before trusting it. */
  warn: boolean;
}

export type AgedGame = Pick<Game, "id" | "date" | "startsAt" | "status" | "markets">;

function ago(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} hr` : `${Math.floor(hours / 24)} days`;
}

/**
 * How long ago the provider confirmed what is on screen, for the game in view
 * or the oldest of several. Null when nothing shown is still open: a game past
 * its tip keeps its last price, which has no age. `now` is the server's clock
 * in milliseconds.
 */
export function dataAge({ kind, games, checks, now, subject }: {
  kind: AgeKind;
  games: readonly AgedGame[];
  checks: DataChecks | null;
  now: number;
  /** Named when the section shows more than this, such as "Props". */
  subject?: string;
}): DataAgeLine | null {
  const open = games.filter((game) => game.status === "scheduled" && Date.parse(game.startsAt) > now && (kind !== "odds" || game.markets));
  if (open.length === 0) return null;
  const said = (words: string) => (subject ? `${subject} ${words[0]!.toLowerCase()}${words.slice(1)}` : words);
  const unknown = { text: said("Check time not known"), warn: true };
  if (!checks) return unknown;

  const today = easternSlateDay(new Date(now));
  let times: (number | undefined)[];
  let limit = INJURY_WARN_MIN;
  if (kind === "injuries") times = [checks.injuries];
  else {
    const followed = open.filter((game) => checks.nights[game.date]);
    if (followed.length === 0) return open.some((game) => game.date <= today) ? unknown : { text: "Later nights are checked less often", warn: false };
    times = followed.map((game) => checks.nights[game.date]?.[game.id]?.[kind]);
    limit = followed.some((game) => game.date <= today) ? PRICE_WARN_MIN : NEXT_NIGHT_WARN_MIN;
  }
  const known = times.filter((time) => time !== undefined);
  if (known.length < times.length) return unknown;

  const minutes = Math.max(0, Math.floor((now / 1000 - Math.min(...known)) / 60));
  if (minutes >= limit) {
    return { text: `${said(`Not confirmed for ${ago(minutes)}.`)} ${kind === "injuries" ? "Check the latest injury news." : "Check your sportsbook."}`, warn: true };
  }
  return { text: said(minutes < 1 ? "Checked just now" : `Checked ${ago(minutes)} ago`), warn: false };
}
