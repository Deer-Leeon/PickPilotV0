"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { PreviewLock, PreviewStyleSwitch, PreviewWordmark } from "@/components/preview/PreviewChrome";
import { LeadersIcon, LogoMark, MapIcon, MatchupIcon, PropsIcon } from "@/components/shell/icons";
import type { League, SlateDate } from "@/data/types";
import { SlipToggle } from "@/features/slip/SlipToggle";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import { isPreview } from "@/lib/preview";
import { routes } from "@/lib/routes";

interface BroadcastShellProps {
  league: League;
  /** Which rail item is the current page. */
  active: "games" | "matchup" | "props" | "leaders";
  dates?: readonly SlateDate[];
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  /** The game Matchup opens, and the game the map shows. */
  gameId: string | null;
  /** Shown in the header instead of the date tabs alone. "props" and "leaders" keep the date tabs. */
  breadcrumb?: { away: string; home: string } | "props" | "leaders";
  children: ReactNode;
}

/** Header and rail for this page only. The original app shell is left alone. */
export function BroadcastShell({ league, active, dates = [], selectedDate, onSelectDate, gameId, breadcrumb, children }: BroadcastShellProps) {
  const tonight = dates.find((entry) => entry.isToday)?.date;
  const withDate = (href: string) => {
    if (!selectedDate || selectedDate === tonight) return href;
    return href.includes("?") ? `${href}&date=${selectedDate}` : `${href}?date=${selectedDate}`;
  };
  const items = [
    { id: "games" as const, label: "Games", href: withDate(routes.broadcast(league.id, gameId ?? undefined)), Icon: MapIcon },
    { id: "matchup" as const, label: "Matchup", href: withDate(routes.broadcastMatchup(league.id, gameId ?? undefined)), Icon: MatchupIcon },
    { id: "props" as const, label: "Props", href: withDate(routes.broadcastPlayers(league.id)), Icon: PropsIcon },
    { id: "leaders" as const, label: "Leaders", href: withDate(routes.broadcastLeaders(league.id)), Icon: LeadersIcon },
  ];

  return (
    <div className="flex h-full flex-col bg-charcoal text-warm">
      <header className={cn("flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3 sm:px-4", isPreview && "relative z-50")}>
        {isPreview ? (
          <PreviewWordmark href={routes.broadcast(league.id)} className="text-warm" />
        ) : (
          <Link href={routes.studioGames(league.id)} aria-label="Switch to Studio" className="flex shrink-0 items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-raised">
              <LogoMark className="size-4 text-good-fg" />
            </span>
            <span className="hidden text-sm font-bold tracking-tight sm:inline">PickPilot</span>
          </Link>
        )}
        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-black">{league.name}</span>
        <div className="no-scrollbar flex min-w-0 flex-1 items-center justify-center gap-3 overflow-x-auto px-2">
          {breadcrumb === "props" || breadcrumb === "leaders" ? (
            <div className="flex min-w-0 items-center gap-4">
              <p className="shrink-0 truncate font-mono text-[11px] uppercase tracking-[0.16em] text-warm-muted">
                <Link href={withDate(routes.broadcast(league.id, gameId ?? undefined))} className="transition hover:text-warm">
                  Games
                </Link>
                <span className="px-2 text-warm-muted/50">/</span>
                <span className="text-warm">{breadcrumb === "leaders" ? "Hit-Rate Leaders" : "Player Props"}</span>
              </p>
              <div className="flex items-center gap-3">
                {dates.map((entry) => {
                  const selected = entry.date === selectedDate;
                  return (
                    <button
                      key={entry.date}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectDate?.(entry.date)}
                      className={cn(
                        "shrink-0 border-b-2 pb-1 font-mono text-[11px] uppercase tracking-[0.16em] transition",
                        selected ? "border-amber-400 font-semibold text-white" : "border-transparent text-warm-muted hover:text-warm",
                      )}
                    >
                      {entry.isToday ? "Today" : formatWeekdayDate(entry.date)}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : breadcrumb ? (
            <p className="truncate font-mono text-[11px] uppercase tracking-[0.16em] text-warm-muted">
              <Link href={withDate(routes.broadcast(league.id, gameId ?? undefined))} className="transition hover:text-warm">
                Games
              </Link>
              <span className="px-2 text-warm-muted/50">/</span>
              <span className="text-warm">
                {breadcrumb.away} @ {breadcrumb.home}
              </span>
              <span className="px-2 text-warm-muted/50">/</span>
              <span className="text-warm">Matchup</span>
            </p>
          ) : (
            dates.map((entry) => {
              const selected = entry.date === selectedDate;
              return (
                <button
                  key={entry.date}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectDate?.(entry.date)}
                  className={cn(
                    "shrink-0 border-b-2 pb-1 font-mono text-[11px] uppercase tracking-[0.16em] transition",
                    selected ? "border-amber-400 font-semibold text-white" : "border-transparent text-warm-muted hover:text-warm",
                  )}
                >
                  {entry.isToday ? "Today" : formatWeekdayDate(entry.date)}
                </button>
              );
            })
          )}
        </div>
        <PreviewStyleSwitch league={league.id} tone="broadcast" />
        <SlipToggle className="border-white/10 bg-transparent text-warm" />
      </header>
      <PreviewLock>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Command center" className="flex w-14 shrink-0 flex-col gap-1 border-r border-white/10 py-3 sm:w-24">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-current={item.id === active ? "page" : undefined}
              className={cn(
                "mx-1 flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] transition",
                item.id === active ? "bg-warm/10 text-accent" : "text-warm-muted hover:bg-warm/5 hover:text-warm",
              )}
            >
              <item.Icon className="size-4" />
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto sm:overflow-hidden">{children}</div>
      </div>
      </PreviewLock>
    </div>
  );
}
