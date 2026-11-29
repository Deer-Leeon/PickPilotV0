"use client";

import { useEffect, useState } from "react";
import { parseAsString, useQueryStates } from "nuqs";
import { EmptyState } from "@/components/ui/EmptyState";
import type { League, SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { gradeRank, isTopGrade } from "@/lib/research/grades";
import { BroadcastShell } from "./BroadcastShell";
import { CourtLab } from "./CourtLab";
import { PropEdgeMatrix } from "./PropEdgeMatrix";
import { PropEdgeRadar, type EdgeProp } from "./PropEdgeRadar";
import { PropRoster, type PropCategory, type PropSort, type RosterSide } from "./PropRoster";
import { PropStage } from "./PropStage";
import type { BroadcastPropGame, BroadcastPropPlayer } from "./broadcastProps";
import { defaultBroadcastPlayer, type PropLogWindow } from "./propLog";

const VIEWS = [
  { id: "studio", label: "Prop Studio" },
  { id: "court", label: "Court Lab" },
  { id: "radar", label: "Edge Radar" },
] as const;

type PropView = (typeof VIEWS)[number]["id"];

/** Tonight's props. Studio is the queue. Court Lab is the half-court. Edge Radar is empty. */
export function BroadcastPropsScreen({
  league,
  dates,
  date,
  today,
  games,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  games: readonly BroadcastPropGame[];
}) {
  const players = games.flatMap((game) => game.players);
  const fallback = defaultBroadcastPlayer(players.map((player) => ({ id: player.id, grade: player.prop?.grade ?? null })));
  const [params, setParams] = useQueryStates({
    view: parseAsString,
    player: parseAsString,
    date: parseAsString,
    q: parseAsString,
    stat: parseAsString,
    window: parseAsString,
    sort: parseAsString,
    compare: parseAsString,
    game: parseAsString,
  });
  const view: PropView = params.view === "court" || params.view === "radar" ? params.view : "studio";
  const selectedId = params.player && players.some((player) => player.id === params.player) ? params.player : fallback;
  const selected = players.find((player) => player.id === selectedId) ?? null;
  const partner = comparedPlayer(params.compare, selected, games);
  const query = params.q ?? "";
  const category: PropCategory = isCategory(params.stat) ? params.stat : "ALL";
  const sample: PropLogWindow = params.window === "l5" || params.window === "l10" ? params.window : "season";
  const sort: PropSort = params.sort === "grade" || params.sort === "hitRate" ? params.sort : "slate";
  const playerGame = games.find((game) => game.players.some((player) => player.id === selectedId)) ?? games[0] ?? null;
  const activeGame = (params.game ? games.find((game) => game.id === params.game) : null) ?? playerGame;
  const [sideState, setSideState] = useState<{ gameId: string; side: RosterSide }>({ gameId: "", side: "both" });
  const side = sideState.gameId === activeGame?.id ? sideState.side : "both";
  const queue = activeGame ? queueGames([activeGame], query, category, sort) : [];
  const rosterGame = queue[0] ?? null;
  const [courtStat, setCourtStat] = useState<Exclude<PropCategory, "ALL">>("PTS");
  const [gradeTopOnly, setGradeTopOnly] = useState(false);

  const chooseCourtPlayer = (gameId: string, stat: Exclude<PropCategory, "ALL">) => {
    const game = games.find((item) => item.id === gameId);
    if (!game) return;
    const current = game.players.find((player) => player.id === selectedId);
    const next = current?.prop?.stat === stat ? current.id : game.players.find((player) => player.prop?.stat === stat)?.id ?? current?.id ?? game.players[0]?.id;
    if (next) selectPlayer(next);
  };

  const selectView = (next: PropView) => {
    void setParams({ view: next === "studio" ? null : next });
  };
  const selectPlayer = (id: string) => {
    void setParams({ player: id === fallback ? null : id, game: null });
  };
  const selectGame = (id: string, explicit = false) => {
    const game = games.find((item) => item.id === id);
    if (!game) return;
    setSideState({ gameId: id, side: "both" });
    const gameValue = explicit ? id : id === playerGame?.id ? null : id;
    if (game.players.some((player) => player.id === selectedId)) {
      void setParams({ game: gameValue });
      return;
    }
    const opener = defaultBroadcastPlayer(game.players.map((player) => ({ id: player.id, grade: player.prop?.grade ?? null }))) ?? game.players[0]?.id ?? null;
    void setParams({ player: opener && opener !== fallback ? opener : null, game: explicit ? id : null });
  };
  const chooseSide = (id: string) => {
    const player = players.find((item) => item.id === id);
    const game = games.find((item) => item.players.some((entry) => entry.id === id));
    if (player && game) setSideState({ gameId: game.id, side: player.teamAbbr === game.homeAbbr ? "home" : "away" });
  };
  const assignA = (id: string) => {
    if (partner?.id === id && selected) {
      void setParams({ player: id === fallback ? null : id, compare: compareParam(selected.id, players.find((item) => item.id === id) ?? null, games) });
      return;
    }
    void setParams({ player: id === fallback ? null : id });
  };
  const assignB = (id: string) => {
    if (partner?.id === id) {
      void setParams({ compare: "none" });
      return;
    }
    if (selected?.id === id && partner) {
      void setParams({ player: partner.id === fallback ? null : partner.id, compare: compareParam(id, partner, games) });
      return;
    }
    void setParams({ compare: compareParam(id, selected, games) });
  };
  const selectDate = (next: string) => {
    void setParams({ date: next === today ? null : next, player: null, compare: null });
  };
  const visible = (rosterGame?.players ?? []).filter((player) => side === "both" || player.teamAbbr === (side === "away" ? rosterGame?.awayAbbr : rosterGame?.homeAbbr));
  const step = (delta: number) => {
    const index = visible.findIndex((player) => player.id === selectedId);
    const next = visible[delta > 0 ? (index < 0 ? 0 : index + 1) : index <= 0 ? -1 : index - 1];
    if (next) selectPlayer(next.id);
  };

  const visibleIds = visible.map((player) => player.id).join("\n");
  useEffect(() => {
    if (view === "court") return;
    const ids = visibleIds.split("\n").filter(Boolean);
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      const index = ids.indexOf(selectedId ?? "");
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const next = ids[delta > 0 ? (index < 0 ? 0 : index + 1) : index <= 0 ? -1 : index - 1];
      if (next) void setParams({ player: next === fallback ? null : next });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, visibleIds, selectedId, fallback, setParams]);

  return (
    <BroadcastShell league={league} active="props" gameId={activeGame?.id ?? games[0]?.id ?? null} breadcrumb="props" dates={dates} selectedDate={date} onSelectDate={selectDate}>
      <div className="flex h-full min-h-0 flex-col bg-[#0B0D10]">
        <div className="flex w-full min-w-0 shrink-0 flex-col border-b border-[#1F2633] px-4 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-5" role="tablist" aria-label="Prop views">
          <div className="flex h-9 shrink-0 items-end gap-5">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={view === item.id}
              onClick={() => selectView(item.id)}
              className={cn(
                "h-full border-b-2 text-sm transition",
                view === item.id ? "border-amber-400 font-medium text-white" : "border-transparent text-warm-muted hover:text-white",
              )}
            >
              {item.label}
            </button>
          ))}
          </div>
          <div className="flex h-9 min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {view === "radar" ? (
              <button
                type="button"
                aria-pressed={!params.game || params.game === "all"}
                onClick={() => void setParams({ game: "all" })}
                className={cn(
                  "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                  !params.game || params.game === "all" ? "border-amber-400/60 bg-amber-500/15 text-amber-300" : "border-transparent text-warm-muted hover:text-warm",
                )}
              >
                ALL GAMES
              </button>
            ) : null}
            {games.map((game) => {
              const pressed = view === "radar" ? params.game === game.id : game.id === activeGame?.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => selectGame(game.id, view === "radar")}
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                    pressed ? "border-amber-400/60 bg-amber-500/15 text-amber-300" : "border-transparent text-warm-muted hover:text-warm",
                  )}
                >
                  {game.label}
                </button>
              );
            })}
          </div>
          {view === "radar" ? (
            <div className="flex h-9 w-full min-w-0 items-center gap-1 pr-1 sm:w-auto">
              <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
                {(["ALL", "PTS", "REB", "AST", "3PM", "RA"] as const).map((stat) => (
                  <FilterPill key={stat} pressed={category === stat} onClick={() => void setParams({ stat: stat === "ALL" ? null : stat })}>{stat === "RA" ? "R+A" : stat}</FilterPill>
                ))}
              </div>
              <FilterPill pressed={gradeTopOnly} onClick={() => setGradeTopOnly((on) => !on)}>Grade A / A- Only</FilterPill>
            </div>
          ) : null}
        </div>
        {view === "studio" ? (
          players.length === 0 ? (
            <EmptyState title="No props posted" description="The queue appears once tonight's rotations are up." className="m-auto" />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <PropRoster
                league={league.id}
                game={rosterGame}
                side={side}
                selectedId={selectedId}
                query={query}
                category={category}
                sort={sort}
                onQuery={(value) => void setParams({ q: value.trim() ? value : null })}
                onCategory={(value) => void setParams({ stat: value === "ALL" ? null : value })}
                onSort={(value) => void setParams({ sort: value === "slate" ? null : value })}
                onSide={(next) => setSideState({ gameId: activeGame?.id ?? "", side: next })}
                onSelect={(id) => {
                  chooseSide(id);
                  selectPlayer(id);
                }}
              />
              <PropStage league={league.id} player={selected} window={sample} onWindow={(value) => void setParams({ window: value === "season" ? null : value })} onStep={step} />
            </div>
          )
        ) : view === "court" ? (
          <CourtLab
            league={league.id}
            games={games}
            roster={rosterGame}
            side={side}
            query={query}
            category={category}
            sort={sort}
            onQuery={(value) => void setParams({ q: value.trim() ? value : null })}
            onCategory={(value) => void setParams({ stat: value === "ALL" ? null : value })}
            onSort={(value) => void setParams({ sort: value === "slate" ? null : value })}
            onSide={(next) => setSideState({ gameId: activeGame?.id ?? "", side: next })}
            playerA={selected}
            playerB={partner}
            stat={courtStat}
            onAssignA={assignA}
            onAssignB={assignB}
            onSwap={() => {
              if (!selected || !partner) return;
              void setParams({ player: partner.id === fallback ? null : partner.id, compare: compareParam(selected.id, partner, games) });
            }}
            onClearB={() => void setParams({ compare: "none" })}
            onChooseGame={selectGame}
            onStat={(stat) => {
              setCourtStat(stat);
              if (activeGame) chooseCourtPlayer(activeGame.id, stat);
            }}
            onOpenStudio={() => void setParams({ view: null, compare: null })}
          />
        ) : (
          <EdgeRadar
            league={league.id}
            rows={edgeRows(games, view === "radar" && params.game && params.game !== "all" ? params.game : "all", category, gradeTopOnly)}
            selectedId={selectedId}
            onSelect={(id) => void setParams({ player: id === fallback ? null : id })}
            onOpenStudio={(id) => void setParams({ view: null, player: id === fallback ? null : id, compare: null, game: null })}
          />
        )}
      </div>
    </BroadcastShell>
  );
}

function opponentOf(player: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): string | null {
  if (!player?.opponentName) return null;
  const game = games.find((item) => item.players.some((entry) => entry.id === player.id));
  return game?.players.find((entry) => entry.name === player.opponentName)?.id ?? null;
}

function compareParam(nextId: string, playerA: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): string | null {
  return nextId === opponentOf(playerA, games) ? null : nextId;
}

function comparedPlayer(compare: string | null, playerA: BroadcastPropPlayer | null, games: readonly BroadcastPropGame[]): BroadcastPropPlayer | null {
  const players = games.flatMap((game) => game.players);
  if (!playerA || compare === "none") return null;
  if (compare) return players.find((player) => player.id === compare && player.id !== playerA.id) ?? null;
  const id = opponentOf(playerA, games);
  return id ? players.find((player) => player.id === id) ?? null : null;
}

function FilterPill({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px]", pressed ? "bg-amber-500/20 text-amber-100" : "text-warm-muted hover:text-warm")}
    >
      {children}
    </button>
  );
}

function EdgeRadar({
  league,
  rows,
  selectedId,
  onSelect,
  onOpenStudio,
}: {
  league: string;
  rows: readonly EdgeProp[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenStudio: (id: string) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
      <PropEdgeRadar rows={rows} selectedId={selectedId} onSelect={onSelect} />
      <PropEdgeMatrix league={league} rows={rows} selectedId={selectedId} onSelect={onSelect} onOpenStudio={onOpenStudio} />
    </div>
  );
}

const PROP_CATEGORIES = ["ALL", "PTS", "REB", "AST", "3PM", "RA"] as const;

function isCategory(value: string | null): value is PropCategory {
  return PROP_CATEGORIES.includes(value as PropCategory);
}

function queueGames(games: readonly BroadcastPropGame[], query: string, stat: PropCategory, sort: PropSort): BroadcastPropGame[] {
  const needle = query.trim().toLowerCase();
  return games.flatMap((game) => {
    const matched = game.players.filter((player) => {
      if (needle && !player.name.toLowerCase().includes(needle)) return false;
      return stat === "ALL" || player.prop?.stat === stat;
    });
    const players = sort === "slate" ? matched : [...matched].sort((a, b) => sort === "grade" ? gradeOf(a) - gradeOf(b) : rateOf(b) - rateOf(a));
    return players.length > 0 ? [{ ...game, players }] : [];
  });
}

function gradeOf(player: BroadcastPropPlayer): number {
  return player.prop ? gradeRank(player.prop.grade) : 99;
}

function rateOf(player: BroadcastPropPlayer): number {
  if (!player.hits || player.hits.total <= 0) return -1;
  return player.hits.hits / player.hits.total;
}

function edgeRows(games: readonly BroadcastPropGame[], gameId: string, stat: PropCategory, gradeAOnly: boolean): EdgeProp[] {
  return games.flatMap((game) => {
    if (gameId !== "all" && game.id !== gameId) return [];
    return game.players.flatMap((player) => {
      const prop = player.prop;
      const hits = player.hits;
      if (!prop || !hits || hits.total <= 0) return [];
      if (stat !== "ALL" && prop.stat !== stat) return [];
      if (gradeAOnly && !isTopGrade(prop.grade)) return [];
      return [{ player, matchup: game.label }];
    });
  });
}
