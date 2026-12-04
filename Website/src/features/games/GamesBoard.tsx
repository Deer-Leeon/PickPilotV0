"use client";

import { BestLineLegend } from "@/components/research/BestTag";
import { PageColumn } from "@/components/shell/PageColumn";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Game, GameInjuries, SlateDate } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import { defaultSlateDate } from "@/lib/slateDate";
import { DateTabs } from "./DateTabs";
import { GameCard, PRICE_COLUMNS, TEAM_ROW } from "./GameCard";
import { useSlateDate } from "./useSlateDate";

interface GamesBoardViewProps {
  league: string;
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  games: readonly Game[];
  injuries: Record<string, GameInjuries>;
}

/** The slate: date tabs, column headings and one card per game. Has no state of its own. */
export function GamesBoardView({ league, dates, selectedDate, onSelectDate, games, injuries }: GamesBoardViewProps) {
  const selected = dates.find((entry) => entry.date === selectedDate);

  return (
    <PageColumn>
      <Card variant="frame" className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <h1 className="text-title font-bold tracking-tight whitespace-nowrap text-fg">Upcoming games</h1>
          {games.length > 0 ? <BestLineLegend /> : null}
        </div>

        <DateTabs dates={dates} selected={selectedDate} onSelect={onSelectDate} />

        {games.length === 0 ? (
          <EmptyState
            title={`No games posted for ${selected && !selected.isToday ? formatWeekdayDate(selected.date) : "this date"}`}
            description="Lines appear here once the books post them, usually the evening before."
            className="py-16"
          />
        ) : (
          // One container for the headings and the cards, so both switch layout at the same width.
          <div className="@container">
            <div className={cn(TEAM_ROW, "mt-4 px-4 py-2 text-caption font-medium text-fg-muted sm:px-5")}>
              <span className="hidden @lg:block">Match</span>
              <div className={cn(PRICE_COLUMNS, "text-center")}>
                <span>Spread</span>
                <span>Moneyline</span>
                <span>Total</span>
              </div>
            </div>
            <div className="mt-1 space-y-3.5">
              {games.map((game) => (
                <GameCard key={game.id} league={league} game={game} injuries={injuries[game.id]} />
              ))}
            </div>
          </div>
        )}
      </Card>
    </PageColumn>
  );
}

interface GamesBoardProps {
  league: string;
  dates: readonly SlateDate[];
  /** Games for every date in `dates`, keyed by date. */
  slates: Record<string, Game[]>;
  /** Each game's injury report, keyed by game id. */
  injuries: Record<string, GameInjuries>;
}

const noop = () => {};

/**
 * What the server renders before the URL can be read: the board for today.
 * It is the Suspense fallback for GamesBoard, so the built page already
 * shows the slate and nothing jumps when the browser takes over.
 */
export function GamesBoardFallback({ league, dates, slates, injuries }: GamesBoardProps) {
  const today = defaultSlateDate(dates);
  return <GamesBoardView league={league} dates={dates} selectedDate={today} onSelectDate={noop} games={slates[today] ?? []} injuries={injuries} />;
}

/** The board with its selected date kept in the URL (?date=2026-11-14). */
export function GamesBoard({ league, dates, slates, injuries }: GamesBoardProps) {
  const [selectedDate, setDate] = useSlateDate(dates);
  return <GamesBoardView league={league} dates={dates} selectedDate={selectedDate} onSelectDate={setDate} games={slates[selectedDate] ?? []} injuries={injuries} />;
}
