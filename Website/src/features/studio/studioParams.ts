"use client";

import { useEffect } from "react";
import { parseAsString, parseAsStringLiteral, throttle, useQueryState, useQueryStates } from "nuqs";
import type { Game, SlateDate } from "@/data/types";
import { STUDIO_TRENDS } from "@/lib/research/chart";
import { STAT_WINDOWS } from "@/lib/research/matchup";
import { SAMPLE_WINDOWS } from "@/lib/research/sample";
import { STAT_IDS } from "@/lib/research/stats";
import { EDGE_STATS } from "@/lib/research/studio/scoringEdge";
import { STUDIO_LEADERS_DEFAULTS, STUDIO_LEADER_WINDOWS, STUDIO_MARKETS } from "@/lib/research/studio/studioLeaders";
import {
  GAME_SECTIONS,
  ROTATIONS,
  STUDIO_BREAKDOWNS,
  STUDIO_MATCHUP_DEFAULTS,
  STUDIO_PLAYER_DEFAULTS,
  type StudioPlayerView,
} from "@/lib/routes";
import { useHydrated } from "@/hooks/useHydrated";
import { defaultSlateDate } from "@/lib/slateDate";
import { compareRoster, type StudioRosterPlayer } from "@/lib/research/studio/studioPlayer";

/** The Games colors. Original is the charcoal Studio theme and is left out of the URL. */
export const STUDIO_PALETTES = ["original", "signal", "prism"] as const;
export type StudioPalette = (typeof STUDIO_PALETTES)[number];

export const STUDIO_PALETTE_LABELS: Record<StudioPalette, string> = {
  original: "Original",
  signal: "Signal",
  prism: "Prism",
};

const STUDIO_PALETTE_CLASS = {
  original: "studio-original",
  signal: "studio-signal",
  prism: "studio-prism",
} as const;

const STUDIO_PALETTE_KEY = "pickpilot-studio-palette";
const studioPaletteParser = parseAsStringLiteral(["signal", "prism"] as const).withOptions({ history: "replace" });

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
  if (stored === "signal" || stored === "prism") return stored;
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

/** The studio slate date. Tonight is the default and is left out of the URL. */
export function useStudioDate(dates: readonly SlateDate[]) {
  const today = defaultSlateDate(dates);
  const [date, setDate] = useQueryState("date", parseAsString);
  const selectedDate = date && dates.some((entry) => entry.date === date) ? date : today;
  const selectDate = (next: string) => {
    void setDate(next === today ? null : next);
  };
  return { selectedDate, selectDate, today };
}

/** Date plus the game in front. Tonight and that date's first game are left out of the URL. */
export function useStudioMatchup(dates: readonly SlateDate[], games: readonly Game[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const firstId = night[0]?.id ?? null;
  const gameId = game && night.some((entry) => entry.id === game) ? game : firstId;
  const selectGame = (next: string) => {
    void setGame(next === firstId ? null : next);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
    void setGame(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame };
}

const matchupViewParsers = {
  window: parseAsStringLiteral(STAT_WINDOWS).withDefault(STUDIO_MATCHUP_DEFAULTS.window),
  stat: parseAsStringLiteral(EDGE_STATS).withDefault(STUDIO_MATCHUP_DEFAULTS.stat),
  rotation: parseAsStringLiteral(ROTATIONS).withDefault(STUDIO_MATCHUP_DEFAULTS.rotation),
};

/**
 * Matchup's sample, stat and rotation. They stay in the URL, so Back from a
 * player returns to the same view, and they carry over when the game changes.
 */
export function useStudioMatchupView() {
  const [view, setView] = useQueryStates(matchupViewParsers, { history: "replace" });
  return {
    sample: view.window,
    stat: view.stat,
    rotation: view.rotation,
    setSample: (window: typeof view.window) => void setView({ window }),
    setStat: (stat: typeof view.stat) => void setView({ stat }),
    setRotation: (rotation: typeof view.rotation) => void setView({ rotation }),
  };
}

const sectionParser = parseAsStringLiteral(GAME_SECTIONS)
  .withDefault(STUDIO_MATCHUP_DEFAULTS.section)
  .withOptions({ history: "replace", limitUrlUpdates: throttle(400) });

/** The Matchup section being read. Scrolling rewrites it, so the URL updates are throttled. */
export function useStudioMatchupSection() {
  return useQueryState("section", sectionParser);
}

/** Date plus an optional game. All games is the default and is left out of the URL. */
export function useStudioLeaders(dates: readonly SlateDate[], games: readonly Game[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gameId = game && night.some((entry) => entry.id === game) ? game : null;
  const selectGame = (next: string) => {
    void setGame(next ? next : null);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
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

const statParser = parseAsStringLiteral(STAT_IDS);

const playerViewParsers = {
  stat: statParser,
  window: parseAsStringLiteral(SAMPLE_WINDOWS).withDefault(STUDIO_PLAYER_DEFAULTS.window),
  breakdown: parseAsStringLiteral(STUDIO_BREAKDOWNS).withDefault(STUDIO_PLAYER_DEFAULTS.breakdown),
  trend: parseAsStringLiteral(STUDIO_TRENDS),
};

/**
 * Players' market, window, breakdown view and chart overlay. They stay in the URL, so Back
 * from another page returns to the same view. A missing stat means the player's best market;
 * a missing trend, no overlay.
 */
export function useStudioPlayerView() {
  const [view, setView] = useQueryStates(playerViewParsers, { history: "replace" });
  return {
    stat: view.stat,
    window: view.window,
    breakdown: view.breakdown,
    trend: view.trend,
    setStat: (stat: StudioPlayerView["stat"]) => void setView({ stat }),
    setWindow: (window: StudioPlayerView["window"]) => void setView({ window }),
    setBreakdown: (breakdown: StudioPlayerView["breakdown"]) => void setView({ breakdown }),
    setTrend: (trend: StudioPlayerView["trend"]) => void setView({ trend }),
  };
}

/**
 * Date, an optional game filter, and the player in front. All games and the first player are left out of the URL.
 * Another player opens on his own best market, so a change of player, game or date clears the stat.
 */
export function useStudioPlayers(dates: readonly SlateDate[], games: readonly Game[], roster: readonly StudioRosterPlayer[]) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const [game, setGame] = useQueryState("game", parseAsString.withOptions({ shallow: false }));
  const [player, setPlayer] = useQueryState("player", parseAsString.withOptions({ shallow: false }));
  const [, setStat] = useQueryState("stat", statParser);
  const night = games.filter((entry) => entry.date === selectedDate).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const gameId = game && night.some((entry) => entry.id === game) ? game : null;
  const pool = roster.filter((entry) => night.some((nightGame) => nightGame.id === entry.gameId) && (!gameId || entry.gameId === gameId));
  const bestId = [...pool].sort(compareRoster)[0]?.id ?? null;
  const playerId = player && pool.some((entry) => entry.id === player) ? player : bestId;
  const selectPlayer = (next: string) => {
    if (next === playerId) return;
    void setPlayer(next === bestId ? null : next);
    void setStat(null);
  };
  const selectGame = (next: string) => {
    void setGame(next ? next : null);
    void setPlayer(null);
    void setStat(null);
  };
  const chooseDate = (next: string) => {
    selectDate(next);
    void setGame(null);
    void setPlayer(null);
    void setStat(null);
  };
  return { selectedDate, selectDate: chooseDate, today, night, gameId, selectGame, playerId, selectPlayer };
}
