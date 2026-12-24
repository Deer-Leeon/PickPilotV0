"use client";

import { useId, useState } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { cn } from "@/lib/cn";
import { formatMonthDay, formatRecord, formatWeekdayDate } from "@/lib/format";
import { winRecord, type MockupLastFiveGame } from "@/lib/research/studio/mockupLastFive";
import type { OddsLastEightDay } from "@/lib/research/studio/oddsLastEightDays";
import {
  formatRecentGames,
  formatRest,
  REST_WINDOW,
  restSentence,
  type MockupRestClub,
} from "@/lib/research/studio/teamRest";
import { RankedName } from "../shared/RankedName";
import { fieldLabel } from "../shared/styles";

type FormView = "days" | "games";

const FORM_VIEWS = [
  { value: "days", label: "Last 8 Days" },
  { value: "games", label: "Last 5 Games" },
] as const;

/** One club's recent form. Folded until opened, then Last 8 Days or Last 5 Games. */
export function OddsClubForm({
  rest,
  days,
  games,
  named = false,
}: {
  rest: MockupRestClub;
  days: readonly OddsLastEightDay[];
  games: readonly MockupLastFiveGame[];
  /** True when the column does not already name the club. */
  named?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<FormView>("days");
  const listId = useId();
  const sentence = restSentence(rest);
  const played = days.flatMap((day) => (day.game ? [day.game] : []));
  const eightRecord = winRecord(played);
  const fiveRecord = winRecord(games);
  const record = open && view === "games" ? fiveRecord : eightRecord;
  return (
    <div className="mt-5 min-w-0">
      {named ? (
        <p className={cn(fieldLabel, "mb-1.5")}>
          <RankedName rank={rest.rank} name={rest.team.nickname} />
        </p>
      ) : null}
      <button
        type="button"
        data-odds-form=""
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center gap-2 rounded-lg bg-card px-2.5 py-2 text-left hover:bg-raised active:bg-raised"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-fg">Recent form</span>
          <span className="block text-caption text-fg-muted">{open ? "Hide the games" : "Show last 8 days or last 5 games"}</span>
        </span>
        <span className="flex shrink-0 items-baseline gap-2">
          {record ? <span className="text-body font-semibold tabular-nums text-fg">{formatRecord(record)}</span> : null}
          {rest.restDays !== null ? <span className="text-label font-semibold whitespace-nowrap text-fg">{formatRest(rest.restDays)}</span> : null}
        </span>
        <Chevron open={open} />
      </button>
      {rest.restDays === null ? <p className="mt-1 text-body text-fg-muted">No earlier game this season</p> : null}
      {open ? (
        <div id={listId} className="mt-2">
          <SegmentedControl label="Recent form sample" options={FORM_VIEWS} value={view} onChange={setView} font="sans" />
          {view === "days" ? <EightDayList rest={rest} days={days} /> : <LastFiveList games={games} />}
        </div>
      ) : (
        <div id={listId} hidden />
      )}
      {sentence ? <p className="sr-only">{sentence}</p> : null}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={cn("size-4 shrink-0 text-fg-muted transition-transform motion-reduce:transition-none", open && "rotate-180")}
    >
      <path d="M4 6.2 8 10l4-3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EightDayList({ rest, days }: { rest: MockupRestClub; days: readonly OddsLastEightDay[] }) {
  return (
    <div className="mt-2">
      {rest.recent !== null ? (
        <p className="text-label text-fg-muted">
          {formatRecentGames(rest.recent)} in the last {REST_WINDOW} days
        </p>
      ) : null}
      {days.length > 0 ? (
        <ol className="mt-2 flex flex-col gap-1">
          {days.map((day) => (
            <OddsDayRow key={day.date} day={day} />
          ))}
        </ol>
      ) : null}
    </div>
  );
}

function LastFiveList({ games }: { games: readonly MockupLastFiveGame[] }) {
  if (games.length === 0) return <p className="mt-2 text-body text-fg-muted">No finished games before this one.</p>;
  return (
    <ol className="mt-2 flex flex-col gap-1">
      {games.map((game) => {
        const date = formatMonthDay(game.date);
        return <PlayedDayRow key={`${game.date}-${game.id}`} dateLabel={`${date.month} ${date.day}`} game={game} />;
      })}
    </ol>
  );
}

function OddsDayRow({ day }: { day: OddsLastEightDay }) {
  const date = formatMonthDay(day.date);
  const label = `${date.month} ${date.day}`;
  if (!day.game) {
    return (
      <li className="flex items-center gap-2 rounded-lg bg-card px-2.5 py-1.5">
        <span className="w-12 shrink-0 text-caption tabular-nums text-fg-faint">{label}</span>
        <span aria-hidden="true" className="h-1 w-5 rounded-full bg-fg/20" />
        <span className="sr-only">{formatWeekdayDate(day.date)}: no game</span>
      </li>
    );
  }
  return <PlayedDayRow dateLabel={label} game={day.game} />;
}

function PlayedDayRow({ dateLabel, game }: { dateLabel: string; game: MockupLastFiveGame }) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg bg-card px-2.5 py-1.5">
      <span className="flex min-w-0 items-center gap-2 text-body text-fg">
        <span className="w-12 shrink-0 text-caption tabular-nums text-fg-muted">{dateLabel}</span>
        {game.result ? (
          <>
            <span aria-hidden="true" className={cn("w-3 shrink-0 font-semibold", game.result === "win" ? "text-good-fg" : "text-bad-fg")}>
              {game.result === "win" ? "W" : "L"}
            </span>
            <span className="sr-only">{game.result === "win" ? "Win" : "Loss"} </span>
          </>
        ) : (
          <span className="w-3 shrink-0 text-fg-subtle">–</span>
        )}
        <TeamLogo team={{ abbr: game.opponentAbbr, logoKey: game.opponentLogoKey }} className="size-6!" />
        <span className="whitespace-nowrap">
          {game.atHome ? "vs" : "@"} {game.opponentAbbr}
        </span>
      </span>
      <span data-fit="line" className="shrink-0 text-body tabular-nums text-fg">
        {game.score}–{game.opponentScore}
      </span>
    </li>
  );
}
