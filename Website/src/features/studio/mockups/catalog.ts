/** Groups on the mockups page, in tab order. Pregame is left out of the URL. */
export const MOCKUP_GROUPS = ["pregame", "live", "college", "more"] as const;
export type MockupGroup = (typeof MOCKUP_GROUPS)[number];

export const MOCKUP_GROUP_LABELS: Record<MockupGroup, string> = {
  pregame: "Pregame",
  live: "Live",
  college: "College",
  more: "More",
};

/** Widget ids. The parser and the address both use this list. A reused drawing keeps its id. */
export const MOCKUP_WIDGET_IDS = [
  "share",
  "health",
  "win",
  "last-five",
  "odds",
  "lineups",
  "comparison",
  "injuries",
  "game",
  "standings",
  "bench",
  "top-25",
  "splits",
  "starting-five",
  "movement",
  "ai",
  "teams",
] as const;
export type MockupWidgetId = (typeof MOCKUP_WIDGET_IDS)[number];

export interface MockupWidget {
  id: MockupWidgetId;
  label: string;
  group: MockupGroup;
}

/**
 * The only list of mockup widgets. A new widget is a row here, then either a
 * component registered in `drawn.tsx` or a reason in `MOCKUP_WAITING`. The
 * first row of a group stays out of the URL. College reuses the Pregame and
 * Live drawings, then adds its own tabs.
 */
export const MOCKUP_WIDGETS: readonly MockupWidget[] = [
  { id: "ai", label: "AI preview", group: "pregame" },
  { id: "share", label: "Scoring share", group: "pregame" },
  { id: "health", label: "Health", group: "pregame" },
  { id: "win", label: "Win predictor", group: "pregame" },
  { id: "last-five", label: "Last five", group: "pregame" },
  { id: "odds", label: "Odds", group: "pregame" },
  { id: "lineups", label: "Lineups", group: "pregame" },
  { id: "comparison", label: "Comparison", group: "pregame" },
  { id: "injuries", label: "Injuries", group: "pregame" },
  { id: "teams", label: "Teams", group: "pregame" },
  { id: "game", label: "Game", group: "live" },
  { id: "standings", label: "Standings", group: "live" },
  { id: "share", label: "Scoring share", group: "college" },
  { id: "health", label: "Health", group: "college" },
  { id: "win", label: "Win predictor", group: "college" },
  { id: "last-five", label: "Last five", group: "college" },
  { id: "standings", label: "Standings", group: "college" },
  { id: "odds", label: "Odds", group: "college" },
  { id: "starting-five", label: "Lineups", group: "college" },
  { id: "game", label: "Game", group: "college" },
  { id: "bench", label: "Bench", group: "college" },
  { id: "top-25", label: "Top 25", group: "college" },
  { id: "splits", label: "Venue splits", group: "college" },
  { id: "ai", label: "AI preview", group: "college" },
  { id: "movement", label: "Line movement", group: "more" },
];

/** Titles for tabs that draw a heading of their own. Scoring share draws its heading with the counting-stat switch. */
export const MOCKUP_WIDGET_TITLES: Partial<Record<MockupWidgetId, string>> = {
  health: "Health",
  win: "Win predictor",
  "last-five": "Last five",
  odds: "Odds",
  lineups: "Starting lineups",
  comparison: "Team comparison",
  injuries: "Injuries",
  game: "Game",
  standings: "Standings",
  bench: "Bench",
  "top-25": "Top 25",
  splits: "Venue splits",
  "starting-five": "Lineups and comparison",
  ai: "AI preview",
  teams: "Team selector",
};

/** Tabs with no drawing, and the data each one is waiting for. Every other tab is drawn. */
export const MOCKUP_WAITING: Partial<Record<MockupWidgetId, string>> = {
  movement: "Needs price snapshots saved through the day. Today only the opening and latest prices are saved.",
};

/** True when this tab has a drawing, which is every tab not waiting for data. */
export function mockupIsDrawn(id: MockupWidgetId): boolean {
  return !(id in MOCKUP_WAITING);
}

/** The widgets in one group, in tab order. */
export function widgetsIn(group: MockupGroup): readonly MockupWidget[] {
  return MOCKUP_WIDGETS.filter((widget) => widget.group === group);
}

/** The tab a group opens on. It is left out of the URL. */
export function firstMockupWidget(group: MockupGroup): MockupWidgetId {
  const first = widgetsIn(group)[0];
  if (!first) throw new Error(`No mockup widgets in ${group}`);
  return first.id;
}

/** A widget id that belongs to the group, or that group's first tab. */
export function mockupWidgetIn(group: MockupGroup, widget: string | null): MockupWidget {
  const rows = widgetsIn(group);
  const found = rows.find((row) => row.id === widget) ?? rows[0];
  if (!found) throw new Error(`No mockup widgets in ${group}`);
  return found;
}
