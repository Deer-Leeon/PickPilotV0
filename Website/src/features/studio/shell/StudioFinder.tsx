"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useRecentStore, type RecentSearch } from "@/components/shell/recentStore";
import { SearchIcon } from "@/components/shell/icons";
import { Sheet } from "@/components/ui/Sheet";
import { SEARCH_INPUT_PROPS } from "@/components/ui/searchInput";
import { useSheetSide } from "@/hooks/useSheetSide";
import { cn } from "@/lib/cn";
import { buildCatalog, searchCatalog, type SearchHit, type SearchTeam } from "@/lib/search/catalog";
import { gameForTeam, searchHref, type DatedGame } from "@/lib/search/destination";
import { TREND_SHOW } from "@/lib/search/trending";
import type { ShellGame, SlateDate } from "@/data/types";
import type { ClubRecord } from "@/lib/slateTeams";
import { Skeleton } from "@/components/ui/Skeleton";
import { pauseIdlePrefetch, prefetchSearchHit } from "../players/prefetchNights";
import { loadSearchIndex, useSearchIndex, useSearchStatus } from "../shared/searchIndexStore";
import { useStampStudio, useStudioDate } from "../studioParams";
import { HitList, type FinderSection, type LinkedHit } from "./FinderList";

export interface FinderData {
  leagueId: string;
  games: readonly ShellGame[];
  records: readonly ClubRecord[];
  dates: readonly SlateDate[];
  /** The revision the shell loaded. The players and trends are asked for once per revision. */
  revision: number;
}

function teamsOf(games: readonly ShellGame[], records: readonly ClubRecord[]): SearchTeam[] {
  const tally = new Map(records.map((record) => [record.id, record]));
  const teams = new Map<string, SearchTeam>();
  for (const game of games) {
    for (const team of [game.away.team, game.home.team]) {
      if (teams.has(team.id)) continue;
      const record = tally.get(team.id);
      teams.set(team.id, {
        id: team.id,
        abbr: team.abbr,
        city: team.city,
        nickname: team.nickname,
        fullName: team.fullName,
        logoKey: team.logoKey,
        wins: record?.wins ?? 0,
        losses: record?.losses ?? 0,
      });
    }
  }
  return [...teams.values()];
}

function useFinder(data: FinderData) {
  const stamp = useStampStudio();
  const index = useSearchIndex();
  const { selectedDate, today } = useStudioDate(data.dates);
  const searches = useRecentStore((state) => state.searches);
  const rememberSearch = useRecentStore((state) => state.rememberSearch);
  const catalog = useMemo(() => buildCatalog(index?.players ?? [], teamsOf(data.games, data.records)), [index, data.games, data.records]);
  const dated = useMemo<DatedGame[]>(
    () => data.games.map((game) => ({ id: game.id, date: game.date, startsAt: game.startsAt, awayId: game.away.team.id, homeId: game.home.team.id })),
    [data.games],
  );
  const link = (hit: SearchHit): LinkedHit | null => {
    const target = gameForTeam(hit.teamId, dated, selectedDate);
    if (hit.kind === "player" && !target) return null;
    return { ...hit, href: stamp(searchHref(data.leagueId, hit.kind, hit.id, target, dated, today, selectedDate)) };
  };
  const recent = (searches ?? []).flatMap((pick) => {
    const hit = catalog.find((item) => item.kind === pick.kind && item.id === pick.id);
    const linked = hit ? link(hit) : null;
    return linked ? [linked] : [];
  });
  const seen = new Set(recent.map((hit) => `${hit.kind}:${hit.id}`));
  const trending = (index?.trends.find((night) => night.date === selectedDate)?.players ?? []).flatMap((pick) => {
    if (seen.has(`player:${pick.id}`)) return [];
    const hit = catalog.find((item) => item.kind === "player" && item.id === pick.id);
    const linked = hit ? link(hit) : null;
    return linked ? [{ ...linked, detail: pick.detail }] : [];
  }).slice(0, TREND_SHOW);
  return { catalog, recent, trending, today, remember: (pick: RecentSearch) => rememberSearch(pick), link };
}

/** The box: a field, and the matches under it. `sheet` leaves the list in the flow; the docked box floats it. */
function FinderBox({ data, sheet = false, onNavigate }: { data: FinderData; sheet?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const { catalog, recent, trending, today, remember, link } = useFinder(data);
  const loaded = useSearchIndex() !== null;
  const status = useSearchStatus();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(sheet);
  const [active, setActive] = useState(0);
  const sections: FinderSection[] = query.trim()
    ? [{ heading: null, hits: searchCatalog(catalog, query).flatMap((hit) => link(hit) ?? []) }]
    : [
        ...(recent.length > 0 ? [{ heading: "Recent", hits: recent }] : []),
        ...(trending.length > 0 ? [{ heading: "Trending", hits: trending }] : []),
      ];
  const shown = open ? sections.flatMap((section) => section.hits) : [];
  const highlighted = shown[active];
  const highlightedHref = highlighted?.kind === "player" ? highlighted.href : null;

  useEffect(() => {
    if (open) void loadSearchIndex(data.leagueId, data.revision);
  }, [open, data.leagueId, data.revision]);

  useEffect(() => {
    if (highlightedHref) prefetchSearchHit(highlightedHref, { league: data.leagueId, today });
  }, [highlightedHref, data.leagueId, today]);

  useEffect(() => {
    if (sheet || !open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open, sheet]);

  const pick = (hit: LinkedHit) => {
    remember({ kind: hit.kind, id: hit.id });
    setQuery("");
    setOpen(false);
    field.current?.blur();
    onNavigate?.();
    if (hit.kind === "player") pauseIdlePrefetch();
    // The list swallows the press so the field keeps focus, which also stops the link from opening. This click moves the page.
    router.push(hit.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActive((index) => {
        if (shown.length === 0) return 0;
        const next = event.key === "ArrowDown" ? index + 1 : index - 1;
        return (next + shown.length) % shown.length;
      });
    } else if (event.key === "Enter") {
      event.preventDefault();
      const hit = shown[active];
      if (hit) pick(hit);
      else event.currentTarget.blur();
    } else if (event.key === "Escape") {
      setOpen(false);
      event.currentTarget.blur();
    }
  };

  const list = shown.length > 0 ? (
    <HitList sections={sections} active={active} setActive={setActive} onPick={pick} listId={listId} />
  ) : open && !loaded && status !== "failed" ? (
    <div role="status" aria-label="Loading players" className="flex flex-col gap-2 p-3">
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  ) : open && !loaded ? (
    <p className="px-3 py-3 text-body text-fg-muted">Players did not load. Close the search and open it again.</p>
  ) : query.trim() && open ? (
    <p className="px-3 py-3 text-body text-fg-muted">No matching players or teams.</p>
  ) : null;

  return (
    <div ref={root} className="relative">
      <div className="relative">
        <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-subtle" />
        <input
          {...SEARCH_INPUT_PROPS}
          role="combobox"
          aria-expanded={shown.length > 0}
          aria-controls={listId}
          aria-activedescendant={shown[active] ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          ref={field}
          value={query}
          placeholder="Players and teams"
          aria-label="Search players and teams"
          onPointerDown={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="w-full rounded-lg bg-inset py-2 pr-2 pl-8 text-body text-fg outline-none placeholder:text-fg-subtle focus-visible:ring-2 focus-visible:ring-accent max-sm:h-11 max-sm:text-name"
        />
      </div>
      {list ? (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className={cn(sheet ? "mt-2" : "absolute top-[calc(100%+0.5rem)] right-0 left-0 z-30 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-xl bg-card shadow-xl")}
        >
          {list}
        </div>
      ) : null}
    </div>
  );
}

/** The docked search, above Stand Outs and the slip. */
export function StudioFinder(data: FinderData) {
  return <FinderBox data={data} />;
}

/** Below the docked column: a button that opens the same search as a sheet. */
export function StudioFinderButton({ pinned = false, ...data }: FinderData & { pinned?: boolean }) {
  const [open, setOpen] = useState(false);
  const side = useSheetSide("right");
  return (
    <>
      <button
        type="button"
        aria-label="Search"
        onClick={() => setOpen(true)}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-raised hover:text-fg active:bg-tint",
          pinned ? undefined : "xl:hidden",
        )}
      >
        <SearchIcon className="size-5" />
      </button>
      <Sheet open={open} onOpenChange={setOpen} side={side} title="Search" size="fit" initialFocus={'button[aria-label="Close"]'}>
        <div className="px-3 pt-3">
          <FinderBox data={data} sheet onNavigate={() => setOpen(false)} />
        </div>
      </Sheet>
    </>
  );
}
