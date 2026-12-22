/**
 * The only place that knows where images live.
 *
 * Data carries keys (logoKey, headshotKey), never URLs. NBA keys are NBA ids
 * and load from NBA.com. A college key is `cbb:` plus the ESPN team id.
 * The sports in the top bar are
 * files in `public/sports`. Both are fine for development and are not licensed
 * for a public product. When licensed images are ready, change these functions
 * and nothing else.
 */

/** The top bar's sports, in `public/sports`. Soccer is a ball: there is no one soccer league. */
const SPORT_LOGOS: Record<string, string> = {
  nfl: "/sports/nfl.svg",
  nba: "/sports/nba.svg",
  nhl: "/sports/nhl.svg",
  cbb: "/sports/cbb.svg",
  soccer: "/sports/soccer.svg",
  cfb: "/sports/cfb.svg",
  mlb: "/sports/mlb.svg",
  wnba: "/sports/wnba.png",
};

export function sportLogoUrl(sportId: string): string | null {
  return SPORT_LOGOS[sportId] ?? null;
}

export function teamLogoUrl(logoKey: string | null): string | null {
  if (!logoKey) return null;
  if (logoKey.startsWith("cbb:")) {
    const id = logoKey.slice(4);
    return id ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png` : null;
  }
  return `https://cdn.nba.com/logos/nba/${logoKey}/primary/L/logo.svg`;
}

/** `card` is the circle. `stage` is the same cutout, large enough for the top three. */
const HEADSHOT_SIZE = { card: "260x190", stage: "1040x760" } as const;

export function playerHeadshotUrl(headshotKey: string | null, size: keyof typeof HEADSHOT_SIZE = "card"): string | null {
  return headshotKey ? `https://cdn.nba.com/headshots/nba/latest/${HEADSHOT_SIZE[size]}/${headshotKey}.png` : null;
}
