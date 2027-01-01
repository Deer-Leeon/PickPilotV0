import { injuriesMatchup, markedPlayers, projectedMatchup, unlinedRosterPlayer } from "./savedMatchups";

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
  /** A CSS selector clicked after the sheet is open, so the check covers what that control shows. */
  then?: string;
  /** The URL opens a sheet by itself. */
  sheet?: boolean;
}

/** Dec 10 is Chicago at Orlando, now final, so the clock does not move this case. */
const MATCHUP = "/nba/studio/matchup?date=2026-12-10&game=chi-orl";
/** A scheduled game still draws Pre-game. A final opens Post-game, so the research cases use this night. */
const PREGAME = projectedMatchup().path;
/** A scheduled college game with a saved line, so Pre-game still draws Odds. */
const COLLEGE_PREGAME = "/cbb/studio/matchup?date=2026-12-21&game=cbb-2504-cbb-251";
/** Dec 10 keeps the rows. An unpinned Leaders follows the clock and can open a night with no props. */
const LEADERS = "/nba/studio/leaders?date=2026-12-10";
const PLAYER = "/nba/studio/players?player=jayson-tatum&date=2026-12-08&game=bos-atl";
const BOARD = "/nba/studio/players?date=2026-12-10";
/** Marked players from the saved report. */
const MARKED = markedPlayers();
/** Dec 10 keeps the next-game row on one night, the way Players pins its slate. */
const TEAM = "/nba/studio/team?team=bos&date=2026-12-10";
const STAND_OUTS = '[data-panel-trigger="standOuts"]';
const SLIP = '[data-panel-trigger="slip"]';

/** Stand Outs and the slip open from every page that has them. */
const PANEL_PAGES = [
  { name: "Games", path: "/nba/studio" },
  { name: "Matchup", path: MATCHUP },
  { name: "Players", path: PLAYER },
  { name: "Leaders", path: LEADERS },
  { name: "Team", path: TEAM },
];

export const PHONE_CASES: readonly PhoneCase[] = [
  { name: "Games", path: "/nba/studio" },
  { name: "Search", path: "/nba/studio", click: 'header button[aria-label="Search"]' },
  { name: "Games date menu", path: "/nba/studio", click: 'nav[aria-label="Context"] button' },

  { name: "Matchup", path: MATCHUP },
  { name: "Matchup pre-game", path: PREGAME },
  { name: "Matchup win and health", path: `${PREGAME}&section=odds` },
  { name: "Matchup recent form", path: `${PREGAME}&section=odds`, press: "[data-odds-form]" },
  { name: "Matchup court", path: `${PREGAME}&section=court` },
  { name: "Matchup lineups", path: `${PREGAME}&section=lineups` },
  { name: "Matchup team lines", path: `${PREGAME}&section=lineups&compare=lines` },
  { name: "Matchup team swap", path: `${PREGAME}&section=lineups&compare=lines`, press: "[data-team-swap]" },
  { name: "Matchup team last 20", path: `${PREGAME}&section=lineups&team=l20` },
  { name: "Matchup team last season", path: `${PREGAME}&section=lineups&team=prior&compare=lines` },
  { name: "Matchup players", path: `${PREGAME}&section=players` },
  { name: "Matchup scoring share", path: `${PREGAME}&section=share` },
  { name: "Matchup share rebounds", path: `${PREGAME}&section=share&dist=reb` },
  { name: "Matchup injuries", path: `${PREGAME}&section=injuries` },
  { name: "Matchup game", path: "/nba/studio/matchup?date=2026-12-23&game=sas-bkn&section=game" },
  // A scheduled game still shows the saved injury report. A final keeps none.
  { name: "Matchup injuries report", path: injuriesMatchup().path },
  { name: "Matchup bench", path: `${PREGAME}&section=bench` },
  { name: "Matchup bench L10", path: `${PREGAME}&section=bench&bench=l10` },
  { name: "Matchup lineups status", path: `${PREGAME}&section=lineups` },
  { name: "Matchup preview open", path: `${PREGAME}&section=odds`, open: "Stand Outs" },
  // The check drops the "@" from a label, and the header's game menu is the first button that starts "CHI".
  { name: "Matchup game menu", path: MATCHUP, open: "CHI" },
  { name: "Matchup next game", path: MATCHUP, press: '[aria-label="Next game"]' },
  { name: "Matchup star", path: MATCHUP, press: "[data-night-star]" },

  { name: "Players", path: PLAYER },
  { name: "Players board", path: BOARD },
  { name: "Players board one game", path: `${BOARD}&games=chi-orl` },
  { name: "Players board filtered", path: `${BOARD}&games=chi-orl,por-dal&cats=PTS,AST,REB,3PM,PA,PR,RA,PRA&sample=season&sort=hitRate` },
  { name: "Players board games", path: BOARD, click: '[data-board-menu="games"] > button' },
  { name: "Players board stat menu", path: `${BOARD}&cats=PTS,PRA`, click: '[data-board-menu="stats"] > button' },
  { name: "Players board sample", path: BOARD, click: '[data-board-menu="sample"] > button' },
  { name: "Players board sort", path: BOARD, click: '[data-board-menu="sort"] > button' },
  { name: "Players board search idle", path: BOARD, press: '[role="search"][aria-label="Players"] [data-column-search]' },
  { name: "Players board choose player", path: BOARD, open: "Choose a player" },
  { name: "Players board column search", path: `${BOARD}&q=celtics`, open: "Choose a player" },
  { name: "Players board search", path: `${BOARD}&find=bulls+guards+l5` },
  { name: "Players board search games", path: `${BOARD}&find=bulls` },
  { name: "Players board search player", path: `${BOARD}&find=giddey` },
  { name: "Players board search elsewhere", path: "/nba/studio/players?date=2026-12-08&find=jokic" },
  { name: "Players board no match", path: `${BOARD}&find=gideyy` },
  { name: "Players board empty", path: `${BOARD}&cats=AST&find=zzzzzzzz` },
  { name: "Players games menu", path: `${PLAYER}&only=1`, open: "Change player", then: '[data-column-menu="games"] > button' },
  { name: "Players search", path: `${PLAYER}&q=celtics+guards`, open: "Change player" },
  { name: "Players search games", path: `${PLAYER}&q=celtics`, open: "Change player" },
  { name: "Players search no match", path: `${PLAYER}&q=tadom`, open: "Change player" },
  { name: "Players game log", path: `${PLAYER}&tab=log` },
  { name: "Players minutes overlay", path: `${PLAYER}&trend=min` },
  { name: "Players change player", path: PLAYER, open: "Change player" },
  { name: "Players change player longest lines", path: `${PLAYER}&cat=PRA&stat=PRA`, open: "Change player" },
  { name: "Players change player games", path: PLAYER, open: "Change player", then: "[data-column-tile] a[aria-expanded=true]" },
  { name: "Players all markets", path: PLAYER, open: "All markets" },
  { name: "Players filters", path: PLAYER, open: "Filters" },
  { name: "Players teammates", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-25&game=mia-bos", open: "Filters" },
  { name: "Players filter search", path: "/nba/studio/players?player=jayson-tatum&date=2026-12-25&game=mia-bos", open: "Filters" },
  { name: "Players filters old all", path: `${PLAYER}&filters=n:all`, open: "Filters" },
  { name: "Players filters opp rankings", path: PLAYER, open: "Filters" },
  { name: "Players filters challenging", path: `${PLAYER}&filters=dvp:1~10`, open: "Filters" },
  { name: "Players filters L10 ranks", path: `${PLAYER}&filters=rw:l10,dvp:1~10`, open: "Filters" },
  { name: "Players filters stacked", path: `${PLAYER}&filters=s:2024,2025,2026,n:20,away,defRtg:21~30,transition:1~20`, open: "Filters" },
  { name: "Players seasons", path: `${PLAYER}&filters=s:2024,2026` },
  { name: "Players more stats", path: PLAYER, click: "[data-stat-tabs] > button" },
  { name: "Players custom line", path: `${PLAYER}&stat=FSPP&tab=log` },
  { name: "Players double-double", path: `${PLAYER}&stat=DD&tab=log` },
  { name: "Players injury mark", path: MARKED.listed.path, click: "header [data-injury-mark]" },
  { name: "Players injury mark column", path: MARKED.added.path, open: "Change player" },
  { name: "Players injury mark board", path: MARKED.listed.board },
  { name: "Players out without games", path: MARKED.idle.path },
  { name: "Players unlined roster", path: unlinedRosterPlayer().path },

  { name: "Leaders", path: LEADERS },
  { name: "Leaders season", path: `${LEADERS}&window=season` },
  { name: "Leaders market menu", path: LEADERS, click: 'button[aria-label^="Market:"]' },

  { name: "Team", path: TEAM },

  ...PANEL_PAGES.flatMap(({ name, path }) => [
    { name: `${name} stand outs`, path, click: STAND_OUTS },
    { name: `${name} slip`, path, click: SLIP },
  ]),
  { name: "Matchup standings", path: MATCHUP, click: STAND_OUTS, then: 'input[data-panel-pick][value="standings"]' },
  { name: "Matchup standings next game", path: MATCHUP, click: STAND_OUTS, then: 'a[aria-label="Boston Celtics next game"]' },

  { name: "League menu", path: "/nba/studio", click: '[aria-label="PickPilot menu"]' },

  { name: "College Games", path: "/cbb/studio" },
  { name: "College Search", path: "/cbb/studio", click: 'header button[aria-label="Search"]' },
  { name: "College Team", path: "/cbb/studio/team?team=cbb-127&date=2026-11-02" },
  { name: "College Team no box", path: "/cbb/studio/team?team=cbb-2010" },
  { name: "College Games date menu", path: "/cbb/studio", click: 'nav[aria-label="Context"] button' },
  { name: "College Games Top 25", path: "/cbb/studio?date=2026-11-02&show=top25" },
  { name: "College Games conference sheet", path: "/cbb/studio?date=2026-11-02", open: "Conference" },
  { name: "College Matchup", path: "/cbb/studio/matchup?date=2026-11-02&game=cbb-2514-cbb-127" },
  { name: "College Matchup pre-game", path: COLLEGE_PREGAME },
  { name: "College Matchup no line", path: "/cbb/studio/matchup?date=2026-12-21&game=cbb-270-cbb-238" },
  { name: "College Matchup preview open", path: `${COLLEGE_PREGAME}&section=odds`, open: "Stand Outs" },
  { name: "College Matchup recent form", path: `${COLLEGE_PREGAME}&section=odds`, press: "[data-odds-form]" },
  { name: "College Matchup scoring share", path: `${COLLEGE_PREGAME}&section=share` },
  { name: "College Matchup Top 25", path: `${COLLEGE_PREGAME}&section=top25` },
  { name: "College Matchup venue splits", path: `${COLLEGE_PREGAME}&section=splits` },
  { name: "College Matchup bench", path: `${COLLEGE_PREGAME}&section=bench` },
  { name: "College Matchup lineups", path: `${COLLEGE_PREGAME}&section=lineups` },
  { name: "College Matchup game", path: "/cbb/studio/matchup?date=2026-12-16&game=cbb-235-cbb-251&section=game" },
  { name: "College Matchup conference", path: "/cbb/studio/matchup?date=2026-12-01&game=cbb-88-cbb-2698", open: "Stand Outs", then: 'input[data-panel-pick][value="standings"]' },
  { name: "College Matchup no box", path: "/cbb/studio/matchup?date=2026-12-21&game=cbb-270-cbb-238&section=bench" },
  { name: "College Players", path: "/cbb/studio/players" },
  { name: "College Players log", path: "/cbb/studio/players?player=cbb-4711255&date=2026-11-02&game=cbb-2514-cbb-127" },
  { name: "College Players season", path: "/cbb/studio/players?player=cbb-4711255&date=2026-11-02&game=cbb-2514-cbb-127&window=season" },
  { name: "College Players chart", path: "/cbb/studio/players?player=cbb-4711255&date=2026-12-22&game=cbb-2473-cbb-127" },
  { name: "College Leaders", path: "/cbb/studio/leaders" },
  { name: "College Leaders night", path: "/cbb/studio/leaders?date=2026-12-22" },
  { name: "College Map", path: "/cbb/studio/map" },
  { name: "College Map busy night", path: "/cbb/studio/map?date=2026-11-02" },
  { name: "College Map other game", path: "/cbb/studio/map?date=2026-11-02&game=cbb-2390-cbb-57" },
  { name: "College Map view", path: "/cbb/studio/map?view=map" },
  { name: "College Map view busy night", path: "/cbb/studio/map?date=2026-11-02&view=map" },
  { name: "College Map view other game", path: "/cbb/studio/map?date=2026-11-02&view=map&game=cbb-2390-cbb-57" },
  { name: "College league menu", path: "/cbb/studio", click: '[aria-label="PickPilot menu"]' },

  { name: "College Games stand outs", path: "/cbb/studio?date=2026-11-02", click: STAND_OUTS },
  { name: "College Games slip", path: "/cbb/studio?date=2026-11-02", click: SLIP },
  { name: "College Matchup stand outs", path: "/cbb/studio/matchup?date=2026-11-02&game=cbb-2514-cbb-127", click: STAND_OUTS },
  { name: "College Matchup slip", path: "/cbb/studio/matchup?date=2026-11-02&game=cbb-2514-cbb-127", click: SLIP },
  { name: "College Matchup finding", path: "/cbb/studio/matchup?date=2026-12-21&game=cbb-270-cbb-238&section=odds", open: "Stand Outs" },
  { name: "College Matchup rest gap", path: "/cbb/studio/matchup?date=2026-12-22&game=cbb-2473-cbb-127&section=odds", open: "Stand Outs" },
  { name: "College Players stand outs", path: "/cbb/studio/players?player=cbb-4711255&date=2026-11-02&game=cbb-2514-cbb-127", click: STAND_OUTS },
  { name: "College Players slip", path: "/cbb/studio/players?player=cbb-4711255&date=2026-12-22&game=cbb-2473-cbb-127", click: SLIP },
  { name: "College Leaders stand outs", path: "/cbb/studio/leaders?date=2026-12-22", click: STAND_OUTS },
  { name: "College Leaders slip", path: "/cbb/studio/leaders?date=2026-12-22", click: SLIP },
  { name: "College Team stand outs", path: "/cbb/studio/team?team=cbb-127&date=2026-11-02", click: STAND_OUTS },
  { name: "College Team slip", path: "/cbb/studio/team?team=cbb-127&date=2026-11-02", click: SLIP },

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
