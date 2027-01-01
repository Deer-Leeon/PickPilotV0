/** The Odds API's answers and the one way to ask for them. */

export interface OddsApiEvent {
  id: string;
  commence_time: string;
  home_team: string;
  away_team: string;
}

export interface OddsApiOutcome {
  name: string;
  description?: string;
  price: number;
  point?: number;
}

export interface OddsApiMarket {
  key: string;
  outcomes: readonly OddsApiOutcome[];
}

export interface OddsApiBookmaker {
  key: string;
  markets: readonly OddsApiMarket[];
}

export interface OddsApiEventOdds extends OddsApiEvent {
  bookmakers: readonly OddsApiBookmaker[];
}

export interface OddsApiAnswer {
  body: unknown;
  /** Credits left this month, and used so far. Null when the answer did not say. */
  remaining: number | null;
  used: number | null;
  /** What this call cost. */
  cost: number | null;
}

export function oddsApiUrl(sport: string, path: string, key: string, params: Record<string, string> = {}): URL {
  const url = new URL(`https://api.the-odds-api.com/v4/sports/${sport}/${path}`);
  url.searchParams.set("apiKey", key);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  return url;
}

function credits(response: Response, name: string): number | null {
  const text = response.headers?.get(name);
  const value = text ? Number(text) : Number.NaN;
  return Number.isFinite(value) ? value : null;
}

export async function askOddsApi(fetchImpl: typeof fetch, url: URL): Promise<OddsApiAnswer> {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Odds API responded ${response.status}`);
  return {
    body: await response.json(),
    remaining: credits(response, "x-requests-remaining"),
    used: credits(response, "x-requests-used"),
    cost: credits(response, "x-requests-last"),
  };
}

/** The games listed for a sport. Asking costs nothing. */
export async function listOddsEvents(fetchImpl: typeof fetch, sport: string, key: string): Promise<OddsApiAnswer & { events: OddsApiEvent[] }> {
  const answer = await askOddsApi(fetchImpl, oddsApiUrl(sport, "events", key));
  if (!Array.isArray(answer.body)) throw new Error("Odds API events were not a list.");
  return { ...answer, events: answer.body as OddsApiEvent[] };
}
