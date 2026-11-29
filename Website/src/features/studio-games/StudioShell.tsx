"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PreviewLock, PreviewStyleSwitch, PreviewWordmark } from "@/components/preview/PreviewChrome";
import { GamesIcon, LeadersIcon, LogoMark, MatchupIcon, PropsIcon } from "@/components/shell/icons";
import type { Game, League, SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import { isPreview } from "@/lib/preview";
import { routes } from "@/lib/routes";

const HOLD_LEAGUE: League = {
  id: "nba",
  name: "NBA",
  emoji: "",
  seasonLabel: "",
  seasonShortLabel: "",
  teamCount: 30,
};

/** The shell alone, so a tab never opens onto an empty black page. */
export function StudioHold() {
  const pathname = usePathname();
  const active = pathname.includes("/studio/leaders")
    ? "leaders"
    : pathname.includes("/studio/players") || pathname.includes("/studio/props")
      ? "props"
      : pathname.includes("/studio/matchup")
        ? "matchup"
        : "games";
  return (
    <StudioShell league={HOLD_LEAGUE} active={active} dates={[]} selectedDate="" onSelectDate={() => {}}>
      <div className="min-h-0 flex-1" />
    </StudioShell>
  );
}

interface StudioShellProps {
  league: League;
  active: "games" | "matchup" | "props" | "leaders";
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  /** When set, the header center is this night's games instead of the date tabs. */
  slate?: readonly Game[];
  gameId?: string | null;
  onSelectGame?: (gameId: string) => void;
  /** When set, a cleared game means every game, and the header offers that choice. */
  allGames?: boolean;
  children: ReactNode;
}

/** Header and icon rail for the studio only. The other two designs are left alone. */
export function StudioShell({ league, active, dates, selectedDate, onSelectDate, slate, gameId, onSelectGame, allGames = false, children }: StudioShellProps) {
  const tonight = dates.find((entry) => entry.isToday)?.date;
  const dated = selectedDate && selectedDate !== tonight ? selectedDate : undefined;
  const ordered = slate ? [...slate].sort((a, b) => a.startsAt.localeCompare(b.startsAt)) : [];
  const firstId = ordered[0]?.id;
  const focus = gameId && ordered.some((game) => game.id === gameId) ? gameId : allGames ? null : firstId;
  const items = [
    { id: "games" as const, label: "Games", href: routes.studioGames(league.id, dated), Icon: GamesIcon },
    { id: "matchup" as const, label: "Matchup", href: routes.studioMatchup(league.id, focus && focus !== firstId ? focus : undefined, dated), Icon: MatchupIcon },
    { id: "props" as const, label: "Props", href: routes.studioPlayers(league.id, undefined, dated, focus ?? undefined), Icon: PropsIcon },
    { id: "leaders" as const, label: "Leaders", href: routes.studioLeaders(league.id, dated), Icon: LeadersIcon },
  ];

  return (
    <div className="flex h-full flex-col bg-[#0D1017] text-warm">
      <header className={cn("flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3 sm:px-4", isPreview && "relative z-50")}>
        {isPreview ? (
          <PreviewWordmark href={routes.studioGames(league.id)} className="text-white" />
        ) : (
          <Link href={routes.games(league.id)} aria-label="Switch to Games" className="flex shrink-0 items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/10">
              <LogoMark className="size-4 text-accent" />
            </span>
            <span className="hidden text-sm font-bold tracking-tight sm:inline">PickPilot</span>
          </Link>
        )}
        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-black">{league.name}</span>
        <div className="no-scrollbar flex min-w-0 flex-1 items-center justify-center gap-3 overflow-x-auto px-2">
          {ordered.length > 0
            ? <>
                {allGames ? (
                  <button type="button" aria-pressed={focus === null} onClick={() => onSelectGame?.("")} className={cn("shrink-0 border-b-2 pb-1 font-[family-name:var(--font-studio-display)] text-[15px] tracking-tight uppercase", focus === null ? "border-amber-400 font-bold text-white" : "border-transparent text-warm-muted hover:text-warm")}>
                    All games
                  </button>
                ) : null}
                {ordered.map((game) => {
                const selected = game.id === focus;
                return (
                  <button
                    key={game.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectGame?.(game.id)}
                    className={cn(
                      "shrink-0 border-b-2 pb-1 font-[family-name:var(--font-studio-display)] text-[15px] tracking-tight uppercase",
                      selected ? "border-amber-400 font-bold text-white" : "border-transparent text-warm-muted hover:text-warm",
                    )}
                  >
                    {game.away.team.abbr} @ {game.home.team.abbr}
                  </button>
                );
              })}
              </>
            : dates.map((entry) => {
            const selected = entry.date === selectedDate;
            return (
              <button
                key={entry.date}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelectDate(entry.date)}
                className={cn(
                  "shrink-0 border-b-2 pb-1 text-[11px] tracking-[0.16em] uppercase",
                  selected ? "border-amber-400 font-semibold text-white" : "border-transparent text-warm-muted hover:text-warm",
                )}
              >
                {entry.isToday ? "Today" : formatWeekdayDate(entry.date)}
              </button>
            );
          })}
        </div>
        <PreviewStyleSwitch league={league.id} tone="studio" />
      </header>
      <PreviewLock>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Studio" className="flex w-14 shrink-0 flex-col gap-1 border-r border-white/10 py-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-label={item.label}
              aria-current={item.id === active ? "page" : undefined}
              title={item.label}
              className={cn(
                "mx-2 flex size-10 items-center justify-center rounded-lg",
                item.id === active ? "bg-amber-400/15 text-amber-300" : "text-warm-muted hover:bg-white/5 hover:text-warm",
              )}
            >
              <item.Icon className="size-4" />
            </Link>
          ))}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
      </PreviewLock>
    </div>
  );
}
