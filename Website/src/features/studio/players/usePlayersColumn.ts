"use client";

import { useMemo, useState } from "react";
import type { PropsParams } from "@/components/research/players/propsParams";
import type { PropSelection } from "@/components/research/players/usePropSelection";
import type { GameCrumb } from "@/components/shell/ContextBar";
import type { Game, StatId } from "@/data/types";
import { useStepKeys } from "@/hooks/useStepKeys";
import { columnRoster, isUnfolded, rosterOrder, type RosterGroup } from "@/lib/research/broadcast/columnRoster";
import type { BoardRow, BoardStat } from "@/lib/research/broadcast/playerBoard";
import { columnGames, listedGames, narrowPatch, statPatch, togglePatch, type ColumnGame, type ColumnPatch } from "@/lib/research/broadcast/playersColumn";
import { routes } from "@/lib/routes";
import { resultPlayers } from "@/lib/search/keptSearch";
import { useMatchupHref } from "../shared/useMatchupHref";
import { useStampStudio } from "../studioParams";
import { warmPlayer } from "./prefetchNights";
import { useColumnSearch, type ColumnSearch } from "./search/useColumnSearch";
import { useSearchSource } from "./search/usePlayersSearch";

type Lead = { label: string; href: string };
type Patch = Record<string, string | null | undefined>;

/** Everything the column and its sheet draw and do. */
export interface PlayersColumnModel {
  /** Every game on the night. */
  games: readonly ColumnGame[];
  /** The games in the list. */
  listed: readonly ColumnGame[];
  /** The expanded game. */
  shown: ColumnGame | null;
  /** Whether the list holds only that game. */
  only: boolean;
  toggle: (gameId: string) => void;
  toggleHref: (gameId: string) => string;
  narrow: (gameId: string | null) => void;
  narrowHref: (gameId: string | null) => string;
  lead: Lead | undefined;
  stat: BoardStat;
  stats: readonly BoardStat[];
  /** `chart` is the market the open player's chart starts on, when known. */
  setStat: (stat: StatId, chart?: StatId | null) => void;
  statHref: (stat: StatId, chart?: StatId | null) => string;
  roster: readonly RosterGroup[];
  /** The expanded game while its rows carry prices, for how old they are. */
  priced: readonly Game[];
  unfolded: (group: RosterGroup) => boolean;
  fold: (group: RosterGroup) => void;
  selectedId: string | null;
  select: (playerId: string) => void;
  playerHref: (playerId: string) => string;
  warm: (playerId: string) => void;
  search: ColumnSearch;
}

const NO_FOLDS: Record<string, boolean> = {};

/** The moves between games and players on one night, with the address each one writes. */
export function usePlayersColumn({
  league,
  date,
  today,
  games,
  rows,
  stat,
  offered,
  state,
  pick,
}: {
  league: string;
  date: string;
  today: string;
  games: readonly Game[];
  rows: readonly BoardRow[];
  stat: BoardStat;
  offered: readonly BoardStat[];
  state: PropsParams;
  pick: PropSelection;
}) {
  const { params, setParams } = state;
  const { view } = pick;
  const matchupHref = useMatchupHref(league);
  const stamp = useStampStudio();
  const dated = date === today ? undefined : date;
  // Built from the rows, so research arriving for one player leaves the tiles and the search index alone.
  const tiles = useMemo(() => {
    const listed = new Map<string, { id: string; players: BoardRow[] }>();
    for (const row of rows) {
      const entry = listed.get(row.gameId) ?? { id: row.gameId, players: [] };
      entry.players.push(row);
      listed.set(row.gameId, entry);
    }
    return columnGames(date, games, [...listed.values()]);
  }, [date, games, rows]);
  const href = (patch: Patch) => stamp(routes.studioPlayersBoard(league, params, patch as Record<string, string | null>));
  const leadFor = (id: string | null): Lead | undefined => {
    const game = games.find((entry) => entry.id === id);
    return game ? { label: "Research matchup", href: matchupHref(game, dated, games[0]?.id) } : undefined;
  };
  const warm = (playerId: string) => void warmPlayer({ league, date, today, playerId });

  const ownId = pick.playerGame?.id ?? null;
  const ownGame = games.find((game) => game.id === ownId) ?? null;

  const shown = tiles.find((tile) => tile.game.id === view.gameId) ?? null;
  const roster = useMemo(() => (shown ? columnRoster(rows, shown.game, stat) : []), [rows, shown, stat]);
  const priced = useMemo(() => (roster.some((group) => group.shown.some((row) => row.line !== null)) ? games.filter((game) => game.id === shown?.game.id) : []), [roster, games, shown]);
  const selectedId = ownId ? pick.selectedId : null;
  const foldKey = `${date}|${view.gameId}`;
  const [folds, setFolds] = useState({ key: foldKey, chosen: NO_FOLDS });
  const chosen = folds.key === foldKey ? folds.chosen : NO_FOLDS;
  const source = useSearchSource({ league, date, today, games: tiles, rows, stat, offered, state, pick, href });
  const search = useColumnSearch(source, state);
  const write = (patch: Patch, history?: "push") => void setParams(patch as Parameters<typeof setParams>[0], history ? { history } : undefined);
  const chart = ownId ? (pick.selected?.prop?.stat ?? null) : undefined;
  // A typed stat goes with the search when a games menu clears it.
  const cleared: Patch = state.query ? { q: null, ...(search.typed ? statPatch(search.typed, offered, chart) : {}) } : {};
  const gamePatch = (id: string): Patch => ({ ...cleared, ...pick.gamePatch(id) });
  const gameMenu = { night: games, onSelect: (id: string) => write(gamePatch(id)), hrefFor: (id: string) => href(gamePatch(id)), lead: leadFor(ownId) };
  const crumb: GameCrumb | undefined = ownGame ? { ...gameMenu, selectedId: ownGame.id, wideOnly: true } : undefined;
  const narrow = (id: string | null): Patch => ({ ...cleared, ...narrowPatch(id, view, ownId) });
  const choose = (next: StatId, from?: StatId | null): Patch => ({ ...statPatch(next, offered, ownId ? (from ?? chart) : undefined), ...search.consume });
  const found = useMemo(() => resultPlayers(search.results), [search.results]);
  const swapTo = pick.partner ? found.find((hit) => hit.id === pick.partner?.id && hit.date === date) : undefined;
  const swapPatch: Patch = swapTo ? search.patchFor(swapTo) : { ...pick.swapPatch, ...search.consume };

  const select = (id: string) => {
    // A group that opened for this player stays open when the next one is chosen.
    const group = roster.find((entry) => entry.folded.some((row) => row.id === selectedId));
    if (group && isUnfolded(group, chosen, selectedId)) setFolds({ key: foldKey, chosen: { ...chosen, [group.team.id]: true } });
    pick.selectPlayer(id);
  };
  const step = (id: string) => {
    const hit = found.find((entry) => entry.id === id);
    if (hit) search.pick(hit);
  };
  useStepKeys({ ids: search.results ? found.map((hit) => hit.id) : rosterOrder(roster, chosen, selectedId), selectedId, onSelect: search.results ? step : select, enabled: selectedId !== null });

  const move = (patch: ColumnPatch) => void setParams(patch);

  const column: PlayersColumnModel = {
    games: tiles,
    listed: listedGames(tiles, view),
    shown,
    only: view.only,
    toggle: (id) => move(togglePatch(id, view, ownId)),
    toggleHref: (id) => href(togglePatch(id, view, ownId)),
    narrow: (id) => write(narrow(id)),
    narrowHref: (id) => href(narrow(id)),
    lead: leadFor(view.gameId),
    stat: search.typed ?? stat,
    stats: offered,
    setStat: (next, from) => write(choose(next, from), "push"),
    statHref: (next, from) => href(choose(next, from)),
    roster,
    priced,
    unfolded: (group) => isUnfolded(group, chosen, selectedId),
    fold: (group) => setFolds({ key: foldKey, chosen: { ...chosen, [group.team.id]: !isUnfolded(group, chosen, selectedId) } }),
    selectedId,
    select,
    playerHref: (id) => href(pick.playerPatch(id)),
    warm,
    search,
  };

  return { column, source, href, crumb, gameMenu, ownGame, warm, allPlayersHref: href(pick.boardPatch()), swap: () => pick.partner && write({ ...swapPatch, compare: null }), swapHref: pick.partner ? href(swapPatch) : "" };
}
