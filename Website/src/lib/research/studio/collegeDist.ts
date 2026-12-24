/** The counting stat on college Scoring share. Points stays out of the URL. */
export const DIST_STATS = ["pts", "reb", "ast", "fg3", "fga"] as const;
export type DistStat = (typeof DIST_STATS)[number];

export const DIST_OPTIONS: { value: DistStat; label: string }[] = [
  { value: "pts", label: "Points" },
  { value: "reb", label: "Rebounds" },
  { value: "ast", label: "Assists" },
  { value: "fg3", label: "3PM" },
  { value: "fga", label: "FGA" },
];
