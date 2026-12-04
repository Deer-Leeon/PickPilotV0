"use client";

import { Fragment, useState, type ReactNode } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { FigureLine } from "@/components/ui/FigureLine";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SideScroller } from "@/components/ui/SideScroller";
import { Term } from "@/components/ui/Term";
import type { PlayerResearch, ProfileScope, ShotZoneSplit } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage, formatMonthDay, formatSigned } from "@/lib/format";
import { explain } from "@/lib/glossary";
import type { StudioBreakdown } from "@/lib/routes";
import { ZONE_LABELS } from "@/lib/research/courtGeometry";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { formatSample } from "@/lib/research/hitRate";
import { isSoftMatchup, isToughMatchup, softZoneShare } from "@/lib/research/matchup";
import { summarizeComps } from "@/lib/research/similar";
import { PLAY_NAMES, POSITION_GROUP_NAMES, SHOT_NAMES } from "@/lib/research/studio/breakdownLabels";
import { StudioHalfCourt } from "./StudioHalfCourt";
import { card, fieldLabel, sectionTitle } from "../shared/styles";

const TABS = [
  { value: "court", label: "Court" },
  { value: "zones", label: "Zone stats" },
  { value: "shots", label: "Shot types" },
  { value: "plays", label: "Play types" },
  { value: "similar", label: "Similar vs opponent" },
] as const satisfies readonly { value: StudioBreakdown; label: string }[];

const SCOPES = [
  { value: "season", label: "Season" },
  { value: "l5", label: "Last 5" },
] as const satisfies readonly { value: ProfileScope; label: string }[];

function defenseTone(rank: number): "soft" | "tough" | "plain" {
  if (isSoftMatchup(rank)) return "soft";
  if (isToughMatchup(rank)) return "tough";
  return "plain";
}

function RankBadge({ rank, opponent }: { rank: number; opponent: string }) {
  const tone = defenseTone(rank);
  return (
    <span
      className={cn(
        "shrink-0 rounded px-1.5 py-0.5 text-label font-semibold tabular-nums",
        tone === "soft" && "bg-good/15 text-good-fg",
        tone === "tough" && "bg-bad/15 text-bad-fg",
        tone === "plain" && "bg-tint text-fg-soft",
      )}
    >
      {opponent} #{rank}
    </span>
  );
}

function ShareBar({ share, rank }: { share: number; rank: number }) {
  const tone = defenseTone(rank);
  return (
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-canvas">
      <span
        className={cn("block h-full rounded-full", tone === "soft" && "bg-good", tone === "tough" && "bg-bad", tone === "plain" && "bg-fg-subtle")}
        style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
      />
    </span>
  );
}

/** One zone, shot type or play type: its name, the figures, its share of his shots, and the opponent's rank against it. */
function SplitRow({
  target,
  name,
  detail,
  share,
  rank,
  opponent,
}: {
  target: string;
  name: string;
  /** Each figure stays on one line; a narrow card wraps between them. */
  detail: readonly ReactNode[];
  share: number;
  rank: number;
  opponent: string;
}) {
  return (
    <li {...flashKey(target)} className="rounded-lg bg-inset px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-body font-semibold text-fg">{name}</p>
          <p className="mt-0.5 text-label text-fg-muted tabular-nums">
            <FigureLine figures={detail} />
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-body font-semibold text-fg tabular-nums">{share}%</span>
          <RankBadge rank={rank} opponent={opponent} />
        </div>
      </div>
      <ShareBar share={share} rank={rank} />
    </li>
  );
}

function EmptyNote({ children }: { children: string }) {
  return <p className="py-8 text-center text-body text-fg-muted">{children}</p>;
}

/** Zones, shot types, play types, and similar players, from the stored profile. */
export function StudioMatchupCard({
  research,
  tab,
  onTabChange,
}: {
  research: PlayerResearch;
  tab: StudioBreakdown;
  onTabChange: (tab: StudioBreakdown) => void;
}) {
  const [scope, setScope] = useState<ProfileScope>("season");
  const { opponent, player, shotProfile, similar } = research;
  const zones = [...shotProfile.zones[scope]].sort((a, b) => b.share - a.share);
  const shots = shotProfile.shotTypes[scope];
  const plays = [...shotProfile.playTypes[scope]].sort((a, b) => b.share - a.share);
  const summary = summarizeComps(similar);
  const softShare = softZoneShare(zones);

  return (
    <section className={cn(card, "@container flex flex-col p-4")}>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className={sectionTitle}>Matchup breakdown</h2>
        {(tab === "court" || tab === "zones") && zones.length > 0 ? (
          <p className="rounded-full bg-tint px-2.5 py-1 text-label text-fg-soft">{softShare}% of his shots come in soft zones</p>
        ) : null}
      </div>
      <div className="mt-3 flex flex-col gap-4 @lg:flex-row">
        <div className="flex shrink-0 flex-col gap-3 @lg:w-40">
          <div>
            <p className={cn(fieldLabel, "mb-1")}>View</p>
            {/* A row that scrolls sideways on a narrow card, the stacked list beside the view from @lg. */}
            <SideScroller className="-m-1 p-1">
              <SegmentedControl label="Matchup breakdown" options={TABS} value={tab} onChange={onTabChange} font="sans" orientation="vertical@lg" />
            </SideScroller>
          </div>
          {tab !== "similar" ? (
            <div>
              <p className={cn(fieldLabel, "mb-1")}>Sample</p>
              <SegmentedControl label="Profile sample" options={SCOPES} value={scope} onChange={setScope} font="sans" />
            </div>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          {tab === "court" ? <CourtView zones={zones} opponent={opponent.abbr} /> : null}
          {tab === "zones" ? <ZoneStats zones={zones} opponent={opponent.abbr} /> : null}
          {tab === "shots" ? (
            shots.length === 0 ? <EmptyNote>No shot types posted.</EmptyNote> : (
              <ul className="space-y-1.5">
                {shots.map((split) => (
                  <SplitRow
                    key={split.type}
                    target={standOutTargets.split("shot", split.type)}
                    name={SHOT_NAMES[split.type]}
                    detail={[`${formatAverage(split.ppg)} pts`, `${formatAverage(split.fga)} shots`, `${formatAverage(split.efficiencyPct)}% ${split.efficiencyLabel}`]}
                    share={split.share}
                    rank={split.oppRank}
                    opponent={opponent.abbr}
                  />
                ))}
              </ul>
            )
          ) : null}
          {tab === "plays" ? (
            plays.length === 0 ? <EmptyNote>No play types posted.</EmptyNote> : (
              <ul className="space-y-1.5">
                {plays.map((split) => (
                  <SplitRow
                    key={split.type}
                    target={standOutTargets.split("play", split.type)}
                    name={PLAY_NAMES[split.type]}
                    detail={[
                      `${formatAverage(split.ppg)} pts`,
                      <Fragment key="ppp">
                        {split.ppp.toFixed(2)} <Term {...explain("PPP")}>PPP</Term>
                      </Fragment>,
                    ]}
                    share={split.share}
                    rank={split.oppRank}
                    opponent={opponent.abbr}
                  />
                ))}
              </ul>
            )
          ) : null}
          {tab === "similar" ? (
            summary.rows.length === 0 ? <EmptyNote>No comparable games posted.</EmptyNote> : (
              <div {...flashKey(standOutTargets.similar)}>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-body text-fg-soft tabular-nums">
                  {summary.hitRate.total > 0 ? <span>{formatSample(summary.hitRate)} went over their line vs {opponent.abbr}</span> : null}
                  {summary.averageDiff !== null ? <span>{formatSigned(summary.averageDiff)} pts against the line</span> : null}
                </p>
                <p className="mt-1 text-label text-fg-subtle">Similar {POSITION_GROUP_NAMES[player.positionGroup]} vs the {opponent.nickname}</p>
                <ul className="mt-3 space-y-1.5">
                  {summary.rows.map((row) => (
                    <li key={`${row.date}:${row.playerName}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg bg-inset px-3 py-2">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="w-12 shrink-0 text-caption text-fg-subtle tabular-nums">{formatMonthDay(row.date)}</span>
                        <PlayerAvatar name={row.playerName} headshotKey={row.headshotKey} className="size-7!" />
                        <span className="text-body text-fg">
                          {row.playerName} <span className="text-fg-subtle">{row.teamAbbr}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-label text-fg-soft tabular-nums">
                        Line {row.line} · scored {row.actual} · {formatSigned(row.diff)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          ) : null}
        </div>
      </div>
    </section>
  );
}

function CourtView({ zones, opponent }: { zones: readonly ShotZoneSplit[]; opponent: string }) {
  if (zones.length === 0) return <EmptyNote>No shot zones posted.</EmptyNote>;
  return (
    <div className="mx-auto max-w-md">
      <StudioHalfCourt zones={zones} opponent={opponent} />
    </div>
  );
}

function ZoneStats({ zones, opponent }: { zones: readonly ShotZoneSplit[]; opponent: string }) {
  if (zones.length === 0) return <EmptyNote>No shot zones posted.</EmptyNote>;
  return (
    <ul className="space-y-1.5">
      {zones.map((zone) => (
        <SplitRow
          key={zone.zone}
          target={standOutTargets.split("zone", zone.zone)}
          name={ZONE_LABELS[zone.zone].name}
          detail={[`${formatAverage(zone.fgPct)}% from the field`]}
          share={zone.share}
          rank={zone.oppRank}
          opponent={opponent}
        />
      ))}
    </ul>
  );
}
