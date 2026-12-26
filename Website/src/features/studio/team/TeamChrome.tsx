"use client";

import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { GameStatus, MatchupSample, Team as Club } from "@/data/types";
import { formatPercent, formatRecord, formatShortDate, formatStreak, formatTipTime, formatWeekdayDate } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import type { DatedGame } from "@/lib/search/destination";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { teamRate, type TeamNight, type TeamResultMarket } from "@/lib/research/team/teamLog";
import type { ClubRecord } from "@/lib/slateTeams";
import type { Streak } from "@/lib/research/streak";
import { RankedName } from "../shared/RankedName";
import { SampleControl } from "../shared/SampleControl";
import { pageTitle } from "../shared/styles";
import { TeamGameLog } from "./TeamGameLog";
import { TeamResultChart } from "./TeamResultChart";

export const TEAM_MARKETS: { value: TeamResultMarket; label: string }[] = [
  { value: "win", label: "Win" },
  { value: "spread", label: "Spread" },
  { value: "total", label: "Total" },
];

export function teamSummary(record: ClubRecord | null, streak: Streak | null): string {
  const decided = record && record.wins + record.losses > 0 ? record : null;
  return [decided ? formatRecord(decided) : null, streak ? formatStreak(streak) : null].filter((part) => part !== null).join(" · ");
}

export function TeamHero({ team, summary, rank }: { team: Club; summary: string; rank?: number | null }) {
  return (
    <div {...flashKey(standOutTargets.hero)} className="flex items-center gap-3">
      <TeamLogo team={team} className="size-14!" />
      <div className="min-w-0">
        <h1 className={pageTitle}>
          <RankedName rank={rank} name={team.fullName} />
        </h1>
        {summary ? <p className="text-body text-fg-muted">{summary}</p> : null}
      </div>
    </div>
  );
}

export function TeamNextGame({
  night,
  dated,
  today,
  abbr,
  href,
}: {
  night: TeamNight;
  dated: readonly DatedGame[];
  today: string;
  abbr: Readonly<Record<string, string>>;
  href: (game: { id: string; date: string; status: GameStatus }, date?: string, firstGameId?: string) => string;
}) {
  const first = dated.filter((game) => game.date === night.date).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]?.id;
  return (
    <Link
      href={href({ id: night.id, date: night.date, status: night.status }, night.date === today ? undefined : night.date, first)}
      className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-card px-4 py-2 hover:bg-raised active:bg-tint"
    >
      <span className="min-w-0">
        <span className="block text-caption text-fg-muted">{rowLabel(night.status)}</span>
        <span className="block text-body font-medium text-fg">
          {night.atHome ? "vs" : "@"} {abbr[night.opponentId] ?? night.opponentId.toUpperCase()}
        </span>
        <span data-fit="line" className="block whitespace-nowrap text-body text-fg-muted">
          {night.status === "final" && night.score !== null && night.opponentScore !== null
            ? `${formatShortDate(night.date)} · ${night.score}–${night.opponentScore}`
            : `${formatWeekdayDate(night.date)} ${formatTipTime(night.startsAt)}`}
        </span>
      </span>
      {night.moneyline !== null ? (
        <span data-fit="price" className="shrink-0 text-body font-semibold whitespace-nowrap tabular-nums text-fg">
          {formatOdds(night.moneyline)}
        </span>
      ) : null}
    </Link>
  );
}

export function TeamResultBlock({
  sample,
  market,
  window,
  seasonLabel,
  samples,
  abbr,
  onMarket,
  onWindow,
}: {
  sample: readonly TeamNight[];
  market: TeamResultMarket;
  window: MatchupSample;
  seasonLabel: string;
  samples?: readonly MatchupSample[];
  abbr: Readonly<Record<string, string>>;
  onMarket: (market: TeamResultMarket) => void;
  onWindow: (window: MatchupSample) => void;
}) {
  const rate = teamRate(sample, market);
  return (
    <section className="@container flex flex-col gap-3 rounded-xl bg-card p-4">
      <SegmentedControl label="Result" options={TEAM_MARKETS} value={market} onChange={onMarket} font="sans" />
      <SampleControl label="Sample" value={window} onChange={onWindow} seasonLabel={seasonLabel} samples={samples} />
      <p className="text-body font-semibold whitespace-nowrap tabular-nums text-fg">
        {rate.rate === null ? "No matching games" : `${rate.hits} of ${rate.total} · ${formatPercent(rate.rate)}`}
      </p>
      {rate.rate !== null ? <TeamResultChart nights={sample} market={market} abbr={abbr} /> : null}
      <TeamGameLog nights={sample} market={market} abbr={abbr} />
    </section>
  );
}

function rowLabel(status: GameStatus): string {
  if (status === "final") return "Last game";
  if (status === "live") return "Live";
  if (status === "postponed") return "Postponed";
  return "Next game";
}
