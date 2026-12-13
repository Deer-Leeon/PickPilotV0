/**
 * The Studio and map pages the phone tests check, in the page check's case
 * shape (`scripts/page-check.js`). A case's name is its key in
 * `known-issues.json` and its screenshot's file name, so renaming one means
 * renaming its entry too.
 */
export interface PhoneCase {
  name: string;
  path: string;
  /** The label a visible button starts with; the audit then covers the sheet it opens. */
  open?: string;
  /** A CSS selector for the control that opens a sheet. */
  click?: string;
  /** A CSS selector for a control that changes the page itself, which is then checked as the page. */
  press?: string;
  /** The URL opens a sheet by itself. */
  sheet?: boolean;
}

/** Dec 10 is Chicago at Orlando, now final, so the clock does not move this case. */
const MATCHUP = "/nba/studio/matchup?date=2026-12-10&game=chi-orl";
/** Dec 13 has games and no posted props, so an unpinned Leaders is an empty list. */
const LEADERS = "/nba/studio/leaders?date=2026-12-10";
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl";
const STAND_OUTS = '[data-panel-trigger="standOuts"]';
const SLIP = '[data-panel-trigger="slip"]';

/** Stand Outs and the slip open from every page that has them. */
const PANEL_PAGES = [
  { name: "Games", path: "/nba/studio" },
  { name: "Matchup", path: MATCHUP },
  { name: "Players", path: PLAYER },
  { name: "Leaders", path: LEADERS },
];

export const PHONE_CASES: readonly PhoneCase[] = [
  { name: "Games", path: "/nba/studio" },
  { name: "Games date menu", path: "/nba/studio", open: "Tonight" },
  { name: "Games 2025", path: "/nba/studio?season=2025" },

  { name: "Matchup", path: MATCHUP },
  { name: "Matchup court", path: `${MATCHUP}&section=court` },
  { name: "Matchup lineups", path: `${MATCHUP}&section=lineups` },
  { name: "Matchup players", path: `${MATCHUP}&section=players` },
  { name: "Matchup scoring share", path: `${MATCHUP}&section=share` },
  { name: "Matchup injuries", path: `${MATCHUP}&section=injuries` },
  // The check drops the "@" from a label, and the header's game menu is the first button that starts "CHI".
  { name: "Matchup game menu", path: MATCHUP, open: "CHI" },

  { name: "Players", path: PLAYER },
  { name: "Players game log", path: `${PLAYER}&tab=log` },
  { name: "Players minutes overlay", path: `${PLAYER}&trend=min` },
  { name: "Players change player", path: PLAYER, open: "Change player" },
  { name: "Players all markets", path: PLAYER, open: "All markets" },

  { name: "Leaders", path: LEADERS },
  { name: "Leaders season", path: `${LEADERS}&window=season` },

  ...PANEL_PAGES.flatMap(({ name, path }) => [
    { name: `${name} stand outs`, path, click: STAND_OUTS },
    { name: `${name} slip`, path, click: SLIP },
  ]),

  { name: "League menu", path: "/nba/studio", click: '[aria-label="PickPilot menu"]' },

  { name: "Map", path: "/nba/studio/map" },
  { name: "Map other game", path: "/nba/studio/map?date=2026-12-10&game=uta-lal" },
  { name: "Map view", path: "/nba/studio/map?view=map" },
  { name: "Map view other game", path: "/nba/studio/map?date=2026-12-10&view=map&game=uta-lal" },
  { name: "Map slip", path: "/nba/studio/map", click: SLIP },

  // An unknown game or player opens the night's first one, so not-found is reached by an unknown league or page.
  { name: "Unknown league", path: "/xyz/studio" },
  { name: "Unknown page", path: "/nba/studio/not-a-page" },
];

/** A case's name as a file name: "Matchup scoring share" is `matchup-scoring-share`. */
export function caseSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
