"use client";

import { useEffect } from "react";
import { parseAsInteger, parseAsString, parseAsStringLiteral, throttle, useQueryState, useQueryStates } from "nuqs";
import type { Game, SlateDate } from "@/data/types";
import { BENCH_SAMPLES } from "@/lib/research/benchDepth";
import { COMPARISON_WINDOWS } from "@/lib/research/matchup";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { DIST_STATS } from "@/lib/research/studio/collegeDist";
import { SHARE_STATS } from "@/lib/research/studio/scoringShare";
import { COMPARISON_VIEWS } from "@/lib/research/studio/teamLines";
import { STUDIO_LEADERS_DEFAULTS, STUDIO_LEADER_WINDOWS, STUDIO_MARKETS } from "@/lib/research/studio/studioLeaders";
import { formatCollegeShows, parseCollegeShows, type CollegeShow } from "@/lib/research/studio/studioSlate";
import type { SampleWindow } from "@/lib/research/sample";
import type { ShotResultView, ShotView } from "@/lib/research/studio/mockupLive";
import { STUDIO_COLLEGE_LINED_WINDOWS, STUDIO_COLLEGE_PLAYER_DEFAULTS, STUDIO_COLLEGE_PLAYER_WINDOWS, STUDIO_GAMES_DEFAULTS, STUDIO_MATCHUP_SECTIONS, ROTATIONS, STUDIO_MATCHUP_DEFAULTS, withStudioSeason } from "@/lib/routes";
import { STAT_IDS } from "@/lib/research/stats";
import { useHydrated } from "@/hooks/useHydrated";
import { defaultSlateDate } from "@/lib/slateDate";

/** Studio's colors, Original and Harbor. Original is left out of the URL. */
export const STUDIO_PALETTES = ["original", "harbor"] as const;
export type StudioPalette = (typeof STUDIO_PALETTES)[number];

export const STUDIO_PALETTE_LABELS: Record<StudioPalette, string> = {
  original: "Original",
  harbor: "Harbor",
};

const STUDIO_PALETTE_CLASS = {
  original: "studio-original",
  harbor: "studio-harbor",
} as const;

const STUDIO_PALETTE_KEY = "pickpilot-studio-palette";
const studioPaletteParser = parseAsStringLiteral(["harbor"] as const).withOptions({ history: "replace" });

/**
 * Games' color. Original is the default and is left out of the URL. A choice
 * is remembered in the browser, so coming back to Games keeps it. Until the
 * page has hydrated, a remembered choice waits, so the server HTML stays on Original.
 */
export function useStudioPalette() {
  const [palette, setPalette] = useQueryState("palette", studioPaletteParser);
  const hydrated = useHydrated();
  const fromUrl: StudioPalette = palette ?? "original";
  useEffect(() => {
    if (!hydrated || fromUrl === "original") return;
    localStorage.setItem(STUDIO_PALETTE_KEY, fromUrl);
  }, [hydrated, fromUrl]);
  const value = fromUrl !== "original" ? fromUrl : hydrated ? rememberedStudioPalette() : "original";
  const selectPalette = (next: StudioPalette) => {
    if (next === "original") localStorage.removeItem(STUDIO_PALETTE_KEY);
    else localStorage.setItem(STUDIO_PALETTE_KEY, next);
    void setPalette(next === "original" ? null : next);
  };
  return { palette: value, selectPalette };
}

/** The class that applies a Games color, including Original's black field. */
export function studioPaletteClass(palette: StudioPalette): string {
  return STUDIO_PALETTE_CLASS[palette];
}

/** The color last chosen, once the page is in the browser. The server stays on Original. */
export function rememberedStudioPalette(): StudioPalette {
  const stored = localStorage.getItem(STUDIO_PALETTE_KEY);
  if (stored === "harbor") return stored;
  return "original";
}

/** Keeps the chosen color on a link. Original adds nothing. */
export function withStudioPalette(href: string, palette: StudioPalette): string {
  if (palette === "original") return href;
  const [path, query] = href.split("?");
  const params = new URLSearchParams(query ?? "");
  params.set("palette", palette);
  return `${path}?${params.toString()}`;
}

/** Keeps the color on a link. The slate never adds a season. */
export function useStampStudio(): (href: string) => string {
  const { palette } = useStudioPalette();
  return (href: string) => withStudioSeason(withStudioPalette(href, palette));
}

const gamesShowParser = parseAsString.withOptions({ history: "replace" });
const gamesConfParser = parseAsString.withOptions({ history: "replace" });

/**
 * College Games filters. All and no conference stay out of the URL.
 * `show` is a comma list of top25, lined, close and national.
 */
export function useStudioCollegeGamesFilters() {
  const [show, setShow] = useQueryState("show", gamesShowParser);
  const [conf, setConf] = useQueryState("conf", gamesConfParser);
  const shows = parseCollegeShows(show);
  const conference = conf && conf !== STUDIO_GAMES_DEFAULTS.conf ? conf : null;
  const selectShows = (next: readonly CollegeShow[]) => {
    void setShow(formatCollegeShows(next));
  };
  const selectConference = (next: string | null) => {
    void setConf(next);
  };
  const clearFilters = () => {
    void setShow(null);
    void setConf(null);
  };
  return { shows, conference, selectShows, selectConference, clearFilters };
}

/** The studio slate date. Tonight is the default and is left out of the URL. */
export function useStudioDate(dates: readonly SlateDate[]) {
  const today = defaultSlateDate(dates);
  const [date, setDate] = useQueryState("date", parseAsString);
  const selectedDate = date && dates.some((entry) => entry.date === date) ? date : today;
  const selectDate = (next: string, options?: { shallow?: boolean; scroll?: boolean }) => {
    void setDate(next === today ? null : next, options);
  };
  return { selectedDate, selectDate, today };
}

/** Date plus the game in front. Tonight and that date's first game are left out of the URL. */
export function useStudioMatchup<T extends Pick<Game, "id" | "date" | "startsAt">>(dates: readonly SlateDate[], games: readonly T[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const firstId = night[0]?.id ?? null;
  const gameId = game && night.some((entry) => entry.id === game) ? game : firstId;
  const selectGame = (next: string) => {
    // Matchup loads only the opened game's tape, and college also its boxes, so the game has to be asked for again.
    void setGame(next === firstId ? null : next, { shallow: false });
  };
  const chooseDate = (next: string) => {
    // That night's lineups are loaded with the page, so the date has to be asked for again.
    selectDate(next, { shallow: false, scroll: false });
    void setGame(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame };
}

export const STUDIO_MAP_VIEWS = ["list", "map"] as const;
export type StudioMapView = (typeof STUDIO_MAP_VIEWS)[number];

const mapViewParser = parseAsStringLiteral(STUDIO_MAP_VIEWS).withDefault("list").withOptions({ history: "replace" });

/**
 * `useStudioMatchup` for a page that carries one night. The URL moves to a new
 * date before its games arrive, so the night on screen stays until they do.
 */
export function useLoadedMatchup<T extends Pick<Game, "id" | "date" | "startsAt">>(dates: readonly SlateDate[], games: readonly T[]) {
  const matchup = useStudioMatchup(dates, games);
  const loaded = games[0]?.date;
  if (loaded === undefined || loaded === matchup.selectedDate) return matchup;
  const night = [...games].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return { ...matchup, selectedDate: loaded, night, gameId: night[0]?.id ?? null };
}

/** The map page's phone view: the list of games (left out of the URL) or the map. Wider screens show both. */
export function useStudioMapView() {
  const [view, setView] = useQueryState("view", mapViewParser);
  return { view, setView: (next: StudioMapView) => void setView(next) };
}

const matchupViewParsers = {
  window: parseAsStringLiteral(MATCHUP_SAMPLES).withDefault(STUDIO_MATCHUP_DEFAULTS.window),
  players: parseAsStringLiteral(MATCHUP_SAMPLES).withDefault(STUDIO_MATCHUP_DEFAULTS.players),
  share: parseAsStringLiteral(MATCHUP_SAMPLES).withDefault(STUDIO_MATCHUP_DEFAULTS.share),
  dist: parseAsStringLiteral([...SHARE_STATS, ...DIST_STATS.filter((stat) => !(SHARE_STATS as readonly string[]).includes(stat))]).withDefault(STUDIO_MATCHUP_DEFAULTS.dist),
  bench: parseAsStringLiteral(BENCH_SAMPLES).withDefault(STUDIO_MATCHUP_DEFAULTS.bench),
  team: parseAsStringLiteral(COMPARISON_WINDOWS).withDefault(STUDIO_MATCHUP_DEFAULTS.team),
  compare: parseAsStringLiteral(COMPARISON_VIEWS).withDefault(STUDIO_MATCHUP_DEFAULTS.compare),
  attack: parseAsStringLiteral(["away", "home"] as const).withDefault(STUDIO_MATCHUP_DEFAULTS.attack),
  stat: parseAsStringLiteral(EDGE_STATS).withDefault(STUDIO_MATCHUP_DEFAULTS.stat),
  rotation: parseAsStringLiteral(ROTATIONS).withDefault(STUDIO_MATCHUP_DEFAULTS.rotation),
};

/**
 * Matchup's section samples, Scoring share's stat, Bench's sample, Team comparison's window, view and offense, stat and rotation. Each
 * section keeps its own sample. They stay in the URL, so Back from a player
 * returns to the same view, and they carry over when the game changes.
 */
export function useStudioMatchupView() {
  const [view, setView] = useQueryStates(matchupViewParsers, { history: "replace" });
  return {
    sample: view.window,
    players: view.players,
    share: view.share,
    dist: view.dist,
    bench: view.bench,
    teamWindow: view.team,
    compare: view.compare,
    attack: view.attack,
    stat: view.stat,
    rotation: view.rotation,
    setSample: (window: typeof view.window) => void setView({ window }),
    setPlayers: (players: typeof view.players) => void setView({ players }),
    setShare: (share: typeof view.share) => void setView({ share }),
    setDist: (dist: typeof view.dist) => void setView({ dist }),
    setBench: (bench: typeof view.bench) => void setView({ bench }),
    setTeamWindow: (team: typeof view.team) => void setView({ team }),
    setCompare: (compare: typeof view.compare) => void setView({ compare }),
    setAttack: (attack: typeof view.attack) => void setView({ attack }),
    setStat: (stat: typeof view.stat) => void setView({ stat }),
    setRotation: (rotation: typeof view.rotation) => void setView({ rotation }),
  };
}

const playParser = parseAsInteger.withOptions({ history: "replace" });
const shotsParser = parseAsStringLiteral(["him", "both", "away", "home", "makes"] as const)
  .withDefault("him")
  .withOptions({ history: "replace" });
const resultParser = parseAsStringLiteral(["makes", "misses"] as const).withOptions({ history: "replace" });
const boxParser = parseAsStringLiteral(["other"] as const).withOptions({ history: "replace" });
const fiveParser = parseAsStringLiteral(["other"] as const).withOptions({ history: "replace" });

/** Game replay's playhead, shot view and box club, and Lineups' five. Defaults stay out of the URL. */
export function useStudioMatchupReplay() {
  const [play, setPlay] = useQueryState("play", playParser);
  const [shots, setShots] = useQueryState("shots", shotsParser);
  const [result, setResult] = useQueryState("result", resultParser);
  const [box, setBox] = useQueryState("box", boxParser);
  const [five, setFive] = useQueryState("five", fiveParser);
  const team: ShotView = shots === "makes" ? "both" : shots;
  const shotResult: ShotResultView = shots === "makes" ? "makes" : (result ?? "all");
  return {
    play,
    shots: team,
    result: shotResult,
    boxOther: box === "other",
    fiveOther: five === "other",
    setPlay: (order: number | null) => void setPlay(order),
    setShots: (next: ShotView) => {
      void setShots(next === "him" ? null : next);
      if (shots === "makes") void setResult("makes");
    },
    setResult: (next: ShotResultView) => {
      void setResult(next === "all" ? null : next);
      if (shots === "makes") void setShots("both");
    },
    setBoxOther: (other: boolean) => void setBox(other ? "other" : null),
    setFiveOther: (other: boolean) => void setFive(other ? "other" : null),
  };
}

const sectionParser = parseAsStringLiteral(STUDIO_MATCHUP_SECTIONS).withOptions({ history: "replace", limitUrlUpdates: throttle(400) });

/** The Matchup section being read. Scrolling rewrites it, so the URL updates are throttled. */
export function useStudioMatchupSection() {
  return useQueryState("section", sectionParser);
}

/** Date plus an optional game. All games is the default and is left out of the URL. */
export function useStudioLeaders<T extends Pick<Game, "id" | "date" | "startsAt">>(dates: readonly SlateDate[], games: readonly T[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gameId = game && night.some((entry) => entry.id === game) ? game : null;
  const selectGame = (next: string) => {
    void setGame(next ? next : null);
  };
  const chooseDate = (next: string) => {
    selectDate(next, { shallow: false, scroll: false });
    void setGame(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame };
}

const leadersViewParsers = {
  window: parseAsStringLiteral(STUDIO_LEADER_WINDOWS).withDefault(STUDIO_LEADERS_DEFAULTS.window),
  market: parseAsStringLiteral(STUDIO_MARKETS).withDefault(STUDIO_LEADERS_DEFAULTS.market),
  grade: parseAsStringLiteral(["A"] as const),
};

/**
 * Leaders' sample window, market and Grade A choice. They stay in the URL, so
 * the Stand Outs panel can follow the board and Back returns to the same view.
 * The defaults are left out of the URL.
 */
export function useStudioLeadersView() {
  const [view, setView] = useQueryStates(leadersViewParsers, { history: "replace" });
  return {
    window: view.window,
    market: view.market,
    gradeA: view.grade === "A",
    setWindow: (window: typeof view.window) => void setView({ window }),
    setMarket: (market: typeof view.market) => void setView({ market }),
    setGradeA: (on: boolean) => void setView({ grade: on ? "A" : null }),
  };
}

const collegePlayerWindowParser = parseAsStringLiteral(STUDIO_COLLEGE_PLAYER_WINDOWS)
  .withDefault(STUDIO_COLLEGE_PLAYER_DEFAULTS.window)
  .withOptions({ history: "replace" });

/** College Players' last 5, last 10 or season. Last 10 stays out of the URL. */
export function useCollegePlayersWindow() {
  const [window, setWindow] = useQueryState("window", collegePlayerWindowParser);
  return {
    window,
    setWindow: (next: SampleWindow) => void setWindow(next === STUDIO_COLLEGE_PLAYER_DEFAULTS.window ? null : next),
  };
}

const collegeLinedParsers = {
  stat: parseAsStringLiteral(STAT_IDS),
  window: parseAsStringLiteral(STUDIO_COLLEGE_LINED_WINDOWS).withDefault("l10"),
  filters: parseAsString,
};

/** A lined college player's market and sample. Last 10 and no market stay out of the URL. */
export function useCollegeLinedParams() {
  const [params, setParams] = useQueryStates(collegeLinedParsers, { history: "replace" });
  return {
    stat: params.stat,
    window: params.window,
    filters: params.filters,
    setStat: (stat: (typeof STAT_IDS)[number] | null) => void setParams({ stat }),
    setWindow: (window: (typeof STUDIO_COLLEGE_LINED_WINDOWS)[number] | null) => void setParams({ window }),
    setFilters: (filters: string | null) => void setParams({ filters }),
  };
}
