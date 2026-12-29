/**
 * The only place that knows where images live.
 *
 * Data carries keys (logoKey, headshotKey), never URLs. NBA keys are NBA ids
 * and load from NBA.com. A college key is `cbb:` plus the ESPN team id.
 * The sports in the top bar are files in `public/sports`.
 *
 * League pictures stay off until written permission covers the use. Team tiles
 * show the abbreviation, headshots show initials, and each sport chip keeps
 * its short name. When that permission is in hand, set SHOW_LEAGUE_PICTURES
 * to true.
 */

/** Off until written permission covers league marks, team logos, and headshots. */
export const SHOW_LEAGUE_PICTURES = false;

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
  if (!SHOW_LEAGUE_PICTURES) return null;
  return SPORT_LOGOS[sportId] ?? null;
}

export function teamLogoUrl(logoKey: string | null): string | null {
  if (!SHOW_LEAGUE_PICTURES || !logoKey) return null;
  if (logoKey.startsWith("cbb:")) {
    const id = logoKey.slice(4);
    return id ? `https://a.espncdn.com/i/teamlogos/ncaa/500/${id}.png` : null;
  }
  return `https://cdn.nba.com/logos/nba/${logoKey}/primary/L/logo.svg`;
}

/** `card` is the circle. `stage` is the same cutout, large enough for the top three. */
const HEADSHOT_SIZE = { card: "260x190", stage: "1040x760" } as const;

export function playerHeadshotUrl(headshotKey: string | null, size: keyof typeof HEADSHOT_SIZE = "card"): string | null {
  if (!SHOW_LEAGUE_PICTURES || !headshotKey) return null;
  return `https://cdn.nba.com/headshots/nba/latest/${HEADSHOT_SIZE[size]}/${headshotKey}.png`;
}
