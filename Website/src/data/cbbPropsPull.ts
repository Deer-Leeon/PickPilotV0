/**
 * Pull college player props from the Odds API onto the Railway save.
 * The website never imports this file. Tests pass a fake fetch.
 */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cbbDir, cbbVendorDir, readSecret } from "./dataPaths";
import {
  CBB_PROP_MARKETS,
  cbbGameStarted,
  cbbPropDue,
  matchCbbOddsEvents,
  mergeCbbProps,
  propsFromCbbEvent,
  type OddsApiEvent,
  type OddsApiEventOdds,
} from "./cbbProps";
import { readSavedCbbFromFiles } from "./savedCbbLoad";
import { writeSavedCbbProps } from "./savedCbbFiles";
import type { SavedCbbProp } from "./fixtures/cbb/savedCbb";

const ODDS = "https://api.the-odds-api.com/v4/sports/basketball_ncaab";

export interface CbbPropsPullOptions {
  now?: Date;
  fetch?: typeof fetch;
  log?: (line: string) => void;
}

function readChecked(): Record<string, number> {
  try {
    return JSON.parse(readFileSync(resolve(cbbVendorDir(), "props-checked.json"), "utf8")) as Record<string, number>;
  } catch {
    return {};
  }
}

function writeChecked(checked: Record<string, number>): void {
  mkdirSync(cbbVendorDir(), { recursive: true });
  const path = resolve(cbbVendorDir(), "props-checked.json");
  writeFileSync(`${path}.part`, `${JSON.stringify(checked)}\n`);
  renameSync(`${path}.part`, path);
}

async function readJson(fetchImpl: typeof fetch, url: URL): Promise<unknown> {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Odds API responded ${response.status}`);
  return response.json();
}

/** Pull, match, and save college player props. A missing key leaves the save alone. */
export async function pullCbbProps(options: CbbPropsPullOptions = {}): Promise<SavedCbbProp[]> {
  if (!process.env.PICKPILOT_DATA?.trim()) {
    throw new Error("College prop pull writes the Railway data folder. Set PICKPILOT_DATA.");
  }
  const log = options.log ?? console.log;
  const key = readSecret("ODDS_API_KEY");
  const saved = readSavedCbbFromFiles();
  if (!key) {
    log("ODDS_API_KEY is missing. College props stay as they are.");
    return saved.props;
  }
  const now = options.now ?? new Date();
  const fetchImpl = options.fetch ?? fetch;
  const eventsUrl = new URL(`${ODDS}/events`);
  eventsUrl.searchParams.set("apiKey", key);
  const listed = await readJson(fetchImpl, eventsUrl);
  if (!Array.isArray(listed)) throw new Error("Odds API events were not a list.");
  const events = listed as OddsApiEvent[];
  const matched = matchCbbOddsEvents(events, saved.games, saved.teams);
  const checked = readChecked();
  const asked = new Set<string>();
  const fresh: SavedCbbProp[] = [];
  for (const { event, game } of matched) {
    if (cbbGameStarted(game, now)) continue;
    if (!cbbPropDue(game, now, checked[game.id])) continue;
    const oddsUrl = new URL(`${ODDS}/events/${event.id}/odds`);
    oddsUrl.searchParams.set("apiKey", key);
    oddsUrl.searchParams.set("regions", "us");
    oddsUrl.searchParams.set("markets", CBB_PROP_MARKETS.join(","));
    oddsUrl.searchParams.set("oddsFormat", "american");
    const body = await readJson(fetchImpl, oddsUrl);
    asked.add(game.id);
    checked[game.id] = now.getTime();
    if (!body || typeof body !== "object") continue;
    fresh.push(...propsFromCbbEvent(body as OddsApiEventOdds, game, saved.logs));
  }
  const props = mergeCbbProps(saved.props, fresh, saved.games, asked, now);
  writeSavedCbbProps(props, cbbDir());
  writeChecked(checked);
  log(`Saved ${props.length} college props after asking ${asked.size} games.`);
  return props;
}
