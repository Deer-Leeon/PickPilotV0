import { TEAM_ALIASES } from "@/lib/search/aliases";
import { fold } from "@/lib/search/normalize";

/** Every club the log can name, by the abbreviation its games carry. A test holds this to the saved clubs. */
export const CLUBS: Readonly<Record<string, readonly [city: string, nickname: string]>> = {
  ATL: ["Atlanta", "Hawks"], BOS: ["Boston", "Celtics"], BKN: ["Brooklyn", "Nets"], CHA: ["Charlotte", "Hornets"], CHI: ["Chicago", "Bulls"],
  CLE: ["Cleveland", "Cavaliers"], DAL: ["Dallas", "Mavericks"], DEN: ["Denver", "Nuggets"], DET: ["Detroit", "Pistons"], GSW: ["Golden State", "Warriors"],
  HOU: ["Houston", "Rockets"], IND: ["Indiana", "Pacers"], LAC: ["Los Angeles", "Clippers"], LAL: ["Los Angeles", "Lakers"], MEM: ["Memphis", "Grizzlies"],
  MIA: ["Miami", "Heat"], MIL: ["Milwaukee", "Bucks"], MIN: ["Minnesota", "Timberwolves"], NOP: ["New Orleans", "Pelicans"], NYK: ["New York", "Knicks"],
  OKC: ["Oklahoma City", "Thunder"], ORL: ["Orlando", "Magic"], PHI: ["Philadelphia", "76ers"], PHX: ["Phoenix", "Suns"], POR: ["Portland", "Trail Blazers"],
  SAC: ["Sacramento", "Kings"], SAS: ["San Antonio", "Spurs"], TOR: ["Toronto", "Raptors"], UTA: ["Utah", "Jazz"], WAS: ["Washington", "Wizards"],
};

/** Every way to write each club, with the clubs it can mean. "la" means two. */
export const CLUB_PHRASES: ReadonlyMap<string, readonly string[]> = (() => {
  const phrases = new Map<string, Set<string>>();
  for (const [abbr, [city, nickname]] of Object.entries(CLUBS)) {
    const full = `${city} ${nickname}`;
    for (const name of [abbr, city, nickname, full, ...(TEAM_ALIASES[full] ?? [])]) {
      const key = fold(name);
      phrases.set(key, (phrases.get(key) ?? new Set()).add(abbr));
    }
  }
  return new Map([...phrases].map(([name, clubs]) => [name, [...clubs]]));
})();
