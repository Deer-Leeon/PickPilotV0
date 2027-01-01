import { lastName } from "@/lib/format";
import { applyQuery, hasActions, parseQuery, seasonsWithData, type SearchMate, type SeasonLogs } from "@/lib/research/filterSearch";
import { CLUBS } from "@/lib/research/filterSearch/clubs";
import { activeChipLabel, applyLogFilters, rankWindowOf, teammateOf, type FilterChip, type LogFilterChoice, type LogGame } from "@/lib/research/logFilters";
import type { SearchOffer } from "./FilterSearch";
import { SEASON_NAMES } from "./SampleControls";

/** "White Without" for a teammate token, or the chip's own words. */
export function tokenLabel(token: string, catalog: readonly FilterChip[], tonight: string, mates: readonly SearchMate[]): string {
  const mate = teammateOf(token);
  if (!mate) return activeChipLabel(token, catalog, tonight);
  return `${lastName(mates.find((person) => person.id === mate.id)?.name ?? mate.id)} ${mate.side === "with" ? "With" : "Without"}`;
}

const listed = (items: readonly string[], joiner: string) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${joiner} ${items.at(-1)}`);

/** What a typed phrase would do: the filters, the games left, and everything worth saying first. */
export function searchOffer(
  query: string,
  choice: LogFilterChoice,
  { catalog, tonight, mates, logs }: { catalog: readonly FilterChip[]; tonight: string; mates: readonly SearchMate[]; logs: SeasonLogs },
): { offer: SearchOffer; next: LogFilterChoice; tokens: readonly string[]; named: readonly string[] } {
  const parsed = parseQuery(query, { mates, tonight });
  const applied = applyQuery(choice, parsed, logs.map((log) => log.year));
  const label = (token: string) => tokenLabel(token, catalog, tonight, mates);
  const next = applied.choice;
  const seasonsSet = parsed.seasons !== null && parsed.seasons.some((year) => !applied.missingSeasons.includes(year));
  const usable = hasActions(parsed) && (parsed.tokens.length > 0 || seasonsSet || parsed.count !== null);
  const parts = usable ? [...applied.added.map(label), ...(seasonsSet ? next.scope.map((year) => SEASON_NAMES[year]) : []), ...(parsed.count !== null ? [`Last ${parsed.count}`] : [])] : [];
  const games = (year: number): readonly LogGame[] => logs.find((log) => log.year === year)?.games ?? [];
  const pool = next.scope.flatMap((year) => games(year));
  const matching = applyLogFilters(pool, [], [], { ...next, scope: [2026], count: "all" }).games.length;
  const notes = [
    ...applied.replaced.map(({ from, to }) => `${label(to)} replaces ${label(from)}`),
    ...applied.missingSeasons.map((year) => `No ${SEASON_NAMES[year]} games for him`),
    ...applied.added.flatMap((token) => {
      const years = seasonsWithData(token, logs, rankWindowOf(next));
      if (years === null || years.some((year) => next.scope.includes(year))) return [];
      const name = activeChipLabel(token.replace(/:.*/, ":~"), catalog, tonight);
      return [years.length === 0 ? `${name} has no data in any season` : `${name} has no data in these seasons. ${listed(years.map((year) => SEASON_NAMES[year]), "and")} ${years.length === 1 ? "has" : "have"} it.`];
    }),
    ...parsed.unclear.map(({ options }) => `Which one: ${listed(options.map((id) => mates.find((person) => person.id === id)?.name ?? CLUBS[id]?.join(" ") ?? id), "or")}?`),
    ...(parts.length > 0 ? parsed.mentioned.map((id) => `Choose With or Without for ${lastName(mates.find((person) => person.id === id)?.name ?? id)} below`) : []),
  ];
  return {
    offer: { parts, games: matching, notes, unknown: parsed.unknown },
    next,
    tokens: parsed.tokens,
    named: [...parsed.mentioned, ...parsed.unclear.flatMap(({ options }) => options), ...parsed.tokens.flatMap((token) => teammateOf(token)?.id ?? [])],
  };
}
