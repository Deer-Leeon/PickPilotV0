"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { Game } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatGamesBehind, formatMatchup, formatStreak, formatWeekdayDate, formatWinPct } from "@/lib/format";
import type { ConferenceRow, ConferenceTable } from "@/lib/research/studio/conferenceTable";
import { teamNextMatchupHref, type ClubGame } from "@/lib/search/destination";
import { useStampStudio } from "../studioParams";
import { fieldLabel, sectionTitle } from "../shared/styles";

const FIGURES = ["W", "L", "PCT", "GB", "STRK"] as const;

/**
 * The matchup card's resting list: each club's conference before the game.
 * Logos are larger than the old page table, and both clubs in the game are filled.
 * A row opens that club's soonest unfinished game.
 */
export function StandingsRail({
  league,
  game,
  tables,
  dated,
  today,
}: {
  league: string;
  game: Game;
  tables: readonly ConferenceTable[];
  dated: readonly ClubGame[];
  today: string;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-3 pt-4 pb-4">
      <h2 className={cn(sectionTitle, "px-1")}>Standings</h2>
      <p className="px-1 pb-3 text-label text-fg-muted">
        Before {formatMatchup(game)} · {formatWeekdayDate(game.date)}
      </p>
      {tables.length === 0 ? (
        <p className="px-1 text-body text-fg-muted">The conference was not saved.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {tables.map((table) => (
            <ConferenceBlock key={table.conference} league={league} table={table} dated={dated} today={today} />
          ))}
        </div>
      )}
    </div>
  );
}

function ConferenceBlock({
  league,
  table,
  dated,
  today,
}: {
  league: string;
  table: ConferenceTable;
  dated: readonly ClubGame[];
  today: string;
}) {
  return (
    <table className="w-full border-separate border-spacing-y-0.5 text-label">
      <caption className="pb-1.5 text-left text-body font-semibold text-fg">{table.conference}</caption>
      <thead>
        <tr className={fieldLabel}>
          <th scope="col" className="w-6 px-1 text-left font-medium">
            <span className="sr-only">Rank</span>#
          </th>
          <th scope="col" className="px-1 text-left font-medium">
            Team
          </th>
          {FIGURES.map((label) => (
            <th key={label} scope="col" className="px-1 text-right font-medium">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <Row key={row.team.id} league={league} row={row} dated={dated} today={today} />
        ))}
      </tbody>
    </table>
  );
}

function Row({
  league,
  row,
  dated,
  today,
}: {
  league: string;
  row: ConferenceRow;
  dated: readonly ClubGame[];
  today: string;
}) {
  const stamp = useStampStudio();
  const href = teamNextMatchupHref(league, row.team.id, dated, today);
  const figures = [
    row.wins,
    row.losses,
    row.pct === null ? null : formatWinPct(row.pct),
    row.gamesBehind === null ? null : formatGamesBehind(row.gamesBehind),
    row.streak ? formatStreak(row.streak) : null,
  ];
  return (
    <tr
      className={cn(
        "relative h-11 tabular-nums",
        row.inGame ? "bg-tint font-semibold text-fg" : "font-normal text-fg-soft",
        href && "hover:bg-raised active:bg-raised",
      )}
    >
      <td className={cn("rounded-l-lg px-1 py-1", row.inGame ? "text-fg" : "text-fg-muted")}>{row.rank}</td>
      <th scope="row" className="px-1 py-1 text-left font-[inherit]">
        {href ? (
          <Link
            href={stamp(href)}
            aria-label={`${row.team.fullName} next game`}
            className="flex min-h-11 items-center gap-2 after:absolute after:inset-0"
          >
            <TeamLogo team={row.team} className="size-8!" />
            <span>{row.team.abbr}</span>
          </Link>
        ) : (
          <span className="flex items-center gap-2">
            <TeamLogo team={row.team} className="size-8!" />
            <span>{row.team.abbr}</span>
          </span>
        )}
      </th>
      {figures.map((figure, index) => (
        <td key={FIGURES[index]} className={cn("px-1 py-1 text-right", index === figures.length - 1 && "rounded-r-lg")}>
          {figure}
        </td>
      ))}
    </tr>
  );
}
