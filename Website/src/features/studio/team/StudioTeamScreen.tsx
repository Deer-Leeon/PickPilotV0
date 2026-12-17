"use client";

import { useRef } from "react";
import Link from "next/link";
import { TeamLogo } from "@/components/media/TeamLogo";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { GameStatus } from "@/data/types";
import { useScrollMemory } from "@/hooks/useScrollMemory";
import { formatPercent, formatRecord, formatShortDate, formatTipTime, formatWeekdayDate } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import type { DatedGame } from "@/lib/search/destination";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { teamRate, teamSample, teamStreak, type TeamNight, type TeamResultMarket } from "@/lib/research/team/teamLog";
import { MatchupSampleControl } from "../matchup/MatchupSampleControl";
import { pageTitle } from "../shared/styles";
import { useMatchupHref } from "../shared/useMatchupHref";
import { StudioPageHeader } from "../shell/StudioPageHeader";
import { useStudioDate } from "../studioParams";
import { linkedNight } from "./linkedNight";
import type { StudioTeamData } from "./loadTeam";
import { TeamGameLog } from "./TeamGameLog";
import { TeamRanks } from "./TeamRanks";
import { TeamResultChart } from "./TeamResultChart";
import { useTeamView } from "./teamParams";

const MARKETS: { value: TeamResultMarket; label: string }[] = [
  { value: "win", label: "Win" },
  { value: "spread", label: "Spread" },
  { value: "total", label: "Total" },
];

/** One club: the record, the next game, the result chart and log, and this season's ranks. */
export function StudioTeamScreen({ league, team, record, dates, dated, nights, profile, abbr }: StudioTeamData) {
  const { selectedDate, selectDate, today } = useStudioDate(dates);
  const { market, window, ranks, setMarket, setWindow, setRanks } = useTeamView();
  const matchupHref = useMatchupHref(league.id);
  const page = useRef<HTMLDivElement>(null);
  useScrollMemory(page);
  const next = linkedNight(team.id, nights, dated, selectedDate);
  const sample = teamSample(nights, window, window === "h2h" ? (next?.opponentId ?? null) : null);
  const rate = teamRate(sample, market);
  const streak = teamStreak(nights);
  const decided = record && record.wins + record.losses > 0 ? record : null;
  const summary = [decided ? formatRecord(decided) : null, streak ? `${streak.side}${streak.length}` : null].filter((part) => part !== null).join(" · ");

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <StudioPageHeader dates={dates} selectedDate={selectedDate} onSelectDate={selectDate} />
      <div ref={page} data-page-scroller className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-6 px-4 py-4 sm:px-6">
          <div {...flashKey(standOutTargets.hero)} className="flex items-center gap-3">
            <TeamLogo team={team} className="size-14!" />
            <div className="min-w-0">
              <h1 className={pageTitle}>{team.fullName}</h1>
              {summary ? <p className="text-body text-fg-muted">{summary}</p> : null}
            </div>
          </div>
          {next ? <TeamNextGame night={next} dated={dated} today={today} abbr={abbr} href={matchupHref} /> : null}
          <section className="@container flex flex-col gap-3 rounded-xl bg-card p-4">
            <SegmentedControl label="Result" options={MARKETS} value={market} onChange={setMarket} font="sans" />
            <MatchupSampleControl label="Sample" value={window} onChange={setWindow} seasonLabel={league.seasonShortLabel} />
            <p className="text-body font-semibold whitespace-nowrap tabular-nums text-fg">
              {rate.rate === null ? "No matching games" : `${rate.hits} of ${rate.total} · ${formatPercent(rate.rate)}`}
            </p>
            {rate.rate !== null ? <TeamResultChart nights={sample} market={market} abbr={abbr} /> : null}
            <TeamGameLog nights={sample} market={market} abbr={abbr} />
          </section>
          <TeamRanks profile={profile} ranks={ranks} teamCount={league.teamCount} onRanks={setRanks} />
        </div>
      </div>
    </div>
  );
}

function TeamNextGame({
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
  href: (game: { id: string; date: string }, date?: string, firstGameId?: string) => string;
}) {
  const first = dated.filter((game) => game.date === night.date).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]?.id;
  return (
    <Link
      href={href({ id: night.id, date: night.date }, night.date === today ? undefined : night.date, first)}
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

function rowLabel(status: GameStatus): string {
  if (status === "final") return "Last game";
  if (status === "live") return "Live";
  if (status === "postponed") return "Postponed";
  return "Next game";
}
