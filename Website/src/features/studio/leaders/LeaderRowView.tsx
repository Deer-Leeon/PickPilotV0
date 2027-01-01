"use client";

import Link from "next/link";
import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamWash } from "@/components/media/TeamWash";
import { GradeBadge } from "@/components/ui/Badge";
import type { StatId } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { rateToneClass } from "@/components/research/rateTone";
import { leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import type { LeaderBoardRow } from "@/lib/research/studio/leaderBoard";
import { formatOdds } from "@/lib/research/odds";
import { isMilestoneLabel } from "@/lib/research/propWording";
import { isCoreStat } from "@/lib/research/stats";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { OddsButton } from "../shared/OddsButton";
import { LEADER_COLUMNS } from "./leadersLayout";

/**
 * One ranked prop. In a narrow list it is two lines: the player with the hit
 * rate on the right, then the grade and the price across the row, so the line
 * and the price always show in full. From the list's `@2xl` it is one grid row.
 */
export function LeaderRowView({ league, row, rank, window, date }: { league: string; row: LeaderBoardRow; rank: number; window: LeaderWindow; date?: string }) {
  const stamp = useStampStudio();
  const record = leaderWindowRecord(row, window);
  const playerId = row.target.kind === "player" ? row.target.playerId : null;
  const stat = row.target.kind === "player" ? row.target.stat : null;
  if (!record || !playerId || !stat || row.line === null) return null;
  const rate = record.hits / record.sample;
  return (
    <li
      {...flashKey(standOutTargets.leader(row.id))}
      className={cn("relative z-0 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg px-3 py-2.5 transition-colors hover:bg-tint active:bg-tint @2xl:gap-y-0", LEADER_COLUMNS)}
    >
      <TeamWash color={row.team.color} quiet />
      <span className="hidden text-right text-label font-semibold text-fg-subtle tabular-nums @2xl:block">#{rank}</span>
      <Link
        href={stamp(routes.studioPlayers(league, playerId, date, undefined, isCoreStat(stat) ? undefined : { stat }))}
        aria-label={`Research ${row.name}`}
        className="group flex min-h-11 w-full min-w-0 items-center gap-3 self-stretch @2xl:min-h-0"
      >
        <span className="w-8 shrink-0 text-label font-semibold text-fg-subtle tabular-nums @2xl:hidden">#{rank}</span>
        <PlayerAvatar name={row.name} headshotKey={row.headshotKey} className="size-9!" />
        <span className="min-w-0">
          <span className="block text-body font-semibold text-balance text-fg group-hover:text-accent-fg @2xl:truncate">{row.name}</span>
          <span className="mt-0.5 block text-label text-fg-muted @2xl:truncate">
            {row.team.abbr} · {row.matchupLabel}
          </span>
        </span>
      </Link>
      <div className="flex flex-col items-end @2xl:contents">
        <span className={cn("text-right text-body font-semibold tabular-nums", rateToneClass(rate))}>{formatPercent(rate)}</span>
        <span className="text-right text-label text-fg-muted tabular-nums">
          {record.hits} of {record.sample}
        </span>
      </div>
      <div className="col-span-2 flex items-center gap-3 pl-11 @2xl:contents">
        <span className="flex w-8 shrink-0 justify-center @2xl:w-auto">{row.grade ? <GradeBadge grade={row.grade} /> : null}</span>
        <SlipButton league={league} row={row} playerId={playerId} stat={stat} hits={record.hits} sample={record.sample} />
      </div>
    </li>
  );
}

function SlipButton({
  league,
  row,
  playerId,
  stat,
  hits,
  sample,
}: {
  league: string;
  row: LeaderBoardRow;
  playerId: string;
  stat: StatId;
  hits: number;
  sample: number;
}) {
  const { legs, toggle } = useSlip();
  if (row.line === null) return null;
  const leg = propLeg({
    league,
    playerId,
    playerName: row.name,
    stat,
    line: row.line,
    side: "over",
    price: row.price,
    milestone: isMilestoneLabel(row.propLabel),
    book: row.book,
    matchup: row.matchupLabel,
    hits,
    sample,
  });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <OddsButton
      saved={saved}
      onToggle={() => toggle(leg)}
      label={leg.price === null ? `${row.name} ${row.propLabel}` : `${row.name} ${row.propLabel} at ${formatOdds(leg.price)}`}
      className="min-h-11 min-w-0 flex-1 px-3 py-2 text-label @2xl:min-h-0 @2xl:w-full"
    >
      <span className="flex w-full items-center justify-between gap-3">
        <span data-fit="line" className="min-w-0 text-left font-semibold">
          {row.propLabel}
        </span>
        {leg.price === null ? (
          row.book ? <BookBadge book={row.book} /> : null
        ) : (
          <span data-fit="price" className="shrink-0 tabular-nums text-fg-muted">
            {formatOdds(leg.price)}
          </span>
        )}
      </span>
    </OddsButton>
  );
}
