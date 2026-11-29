"use client";

import { useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { PlayTypeId, PlayerResearch, ProfileScope, ShotTypeId, ShotZoneSplit } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage, formatMonthDay, formatSigned } from "@/lib/format";
import { ZONE_LABELS } from "@/lib/research/courtGeometry";
import { formatSample } from "@/lib/research/hitRate";
import { isSoftMatchup, isToughMatchup, softZoneShare } from "@/lib/research/matchup";
import { summarizeComps } from "@/lib/research/similar";
import { StudioHalfCourt } from "./StudioHalfCourt";
import { studioChoice, studioChoiceOn, studioDisplay } from "./StudioParts";

const TABS = [
  { id: "court", label: "Court" },
  { id: "zones", label: "Zone Stats" },
  { id: "shots", label: "Shot Types" },
  { id: "plays", label: "Play Types" },
  { id: "similar", label: "Similar vs Opp" },
] as const;

type Tab = (typeof TABS)[number]["id"];

const SHOT_NAMES: Record<ShotTypeId, string> = {
  pullUp: "Pull-Up Jumpers",
  rim: "Rim & Paint (<10 ft)",
  catchShoot: "Catch & Shoot",
};

const PLAY_NAMES: Record<PlayTypeId, string> = {
  pnrHandler: "Pick & Roll Handler",
  iso: "Isolation",
  transition: "Transition",
  spotUp: "Spot-Up",
  postUp: "Post-Up & Off-Screen",
};

const GROUPS = { guards: "Guards", wings: "Forwards", bigs: "Centers" } as const;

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
        "shrink-0 rounded px-1.5 py-0.5 text-[12px] font-semibold tabular-nums",
        tone === "soft" && "bg-emerald-500/15 text-emerald-300",
        tone === "tough" && "bg-rose-500/15 text-rose-300",
        tone === "plain" && "bg-white/[0.08] text-zinc-200",
      )}
    >
      {opponent} #{rank}
    </span>
  );
}

function ShareBar({ share, rank }: { share: number; rank: number }) {
  const tone = defenseTone(rank);
  return (
    <span className="block h-1 overflow-hidden rounded-full bg-white/10">
      <span
        className={cn("block h-full rounded-full", tone === "soft" && "bg-emerald-400/80", tone === "tough" && "bg-rose-400/80", tone === "plain" && "bg-zinc-400")}
        style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
      />
    </span>
  );
}

function EmptyNote({ children }: { children: string }) {
  return <p className="py-6 text-center text-[12px] text-zinc-400">{children}</p>;
}

/** Zones, shot types, play types, and similar players, from the stored profile. */
export function StudioMatchupCard({ research }: { research: PlayerResearch }) {
  const [tab, setTab] = useState<Tab>("court");
  const [scope, setScope] = useState<ProfileScope>("season");
  const { opponent, player, shotProfile, similar } = research;
  const zones = [...shotProfile.zones[scope]].sort((a, b) => b.share - a.share);
  const shots = shotProfile.shotTypes[scope];
  const plays = [...shotProfile.playTypes[scope]].sort((a, b) => b.share - a.share);
  const summary = summarizeComps(similar);
  const softShare = softZoneShare(zones);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720] p-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className={cn(studioDisplay, "text-[18px] leading-none font-bold text-white uppercase")}>Deep matchup breakdown</h3>
          {(tab === "court" || tab === "zones") && zones.length > 0 ? (
            <p className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[12px] text-zinc-200">{softShare}% of Shots in Soft Zones</p>
          ) : null}
        </div>
      </div>
      <div className="mt-2 flex min-h-0 flex-1 gap-3">
        <div className="flex w-[7.25rem] shrink-0 flex-col gap-2">
          {tab !== "similar" ? (
            <div role="radiogroup" aria-label="Profile sample" className="flex flex-col gap-1">
              <p className="px-1 text-[10px] tracking-[0.14em] text-zinc-500 uppercase">Sample</p>
              {(["season", "l5"] as const).map((item) => (
                <button key={item} type="button" role="radio" aria-checked={scope === item} onClick={() => setScope(item)} className={cn("w-full rounded-md px-2 py-1 text-left text-[12px]", scope === item ? studioChoiceOn : cn(studioChoice, "text-zinc-200"))}>
                  {item === "season" ? "Season" : "Last 5"}
                </button>
              ))}
            </div>
          ) : null}
          <div role="tablist" aria-label="Matchup breakdown" className="flex flex-col gap-1 border-t border-white/10 pt-2">
            <p className="px-1 text-[10px] tracking-[0.14em] text-zinc-500 uppercase">View</p>
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)} className={cn("w-full px-2 py-1 text-left text-[12px]", tab === item.id ? studioChoiceOn : cn(studioChoice, "text-zinc-200"))}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className={cn("min-h-0 flex-1", tab === "court" ? "overflow-hidden" : "overflow-y-auto")}>
      {tab === "court" ? <CourtView zones={zones} opponent={opponent.abbr} /> : null}
      {tab === "zones" ? <ZoneStats zones={zones} opponent={opponent.abbr} /> : null}
      {tab === "shots" ? (
        shots.length === 0 ? <EmptyNote>No shot types posted.</EmptyNote> : (
          <ul className="mt-3">
            {shots.map((split) => (
              <li key={split.type} className="border-t border-white/[0.06] py-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-white">{SHOT_NAMES[split.type]}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                      {formatAverage(split.ppg)} PPG · {formatAverage(split.fga)} FGA · {formatAverage(split.efficiencyPct)}% {split.efficiencyLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-zinc-100 tabular-nums">{split.share}%</span>
                    <RankBadge rank={split.oppRank} opponent={opponent.abbr} />
                  </div>
                </div>
                <ShareBar share={split.share} rank={split.oppRank} />
              </li>
            ))}
          </ul>
        )
      ) : null}
      {tab === "plays" ? (
        plays.length === 0 ? <EmptyNote>No play types posted.</EmptyNote> : (
          <ul className="mt-3">
            {plays.map((split) => (
              <li key={split.type} className="border-t border-white/[0.06] py-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-white">{PLAY_NAMES[split.type]}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">{formatAverage(split.ppg)} PPG · {split.ppp.toFixed(2)} PPP</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-zinc-100 tabular-nums">{split.share}%</span>
                    <RankBadge rank={split.oppRank} opponent={opponent.abbr} />
                  </div>
                </div>
                <ShareBar share={split.share} rank={split.oppRank} />
              </li>
            ))}
          </ul>
        )
      ) : null}
      {tab === "similar" ? (
        summary.rows.length === 0 ? <EmptyNote>No comparable games posted.</EmptyNote> : (
          <div className="mt-3">
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-zinc-300 tabular-nums">
              {summary.hitRate.total > 0 ? <span>{formatSample(summary.hitRate)} went over their line vs {opponent.abbr}</span> : null}
              {summary.averageDiff !== null ? <span>{formatSigned(summary.averageDiff)} PTS</span> : null}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">Similar {GROUPS[player.positionGroup]} vs {opponent.nickname}</p>
            <ul className="mt-2">
              {summary.rows.map((row) => (
                <li key={`${row.date}:${row.playerName}`} className="flex items-center justify-between gap-3 border-t border-white/[0.06] py-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-12 shrink-0 text-[10px] text-zinc-500 tabular-nums">{formatMonthDay(row.date)}</span>
                    <PlayerAvatar name={row.playerName} headshotKey={row.headshotKey} className="size-6!" />
                    <span className="truncate text-[12px] text-white">{row.playerName} <span className="text-zinc-500">({row.teamAbbr})</span></span>
                  </span>
                  <span className="shrink-0 text-[11px] text-zinc-300 tabular-nums">
                    Line {row.line} · {row.actual} PTS · {formatSigned(row.diff)}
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
    <div className="flex h-full min-h-0 items-center justify-center">
      <StudioHalfCourt zones={zones} opponent={opponent} />
    </div>
  );
}

function ZoneStats({ zones, opponent }: { zones: readonly ShotZoneSplit[]; opponent: string }) {
  if (zones.length === 0) return <EmptyNote>No shot zones posted.</EmptyNote>;
  return (
    <ul>
      {zones.map((zone) => (
        <li key={zone.zone} className="border-t border-white/[0.06] py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-[13px] font-semibold text-white">{ZONE_LABELS[zone.zone].name}</span>
            <span className="flex shrink-0 items-center gap-2 text-[12px] tabular-nums">
              <span className="text-zinc-300">{formatAverage(zone.fgPct)}% FG</span>
              <span className="font-semibold text-zinc-100">{zone.share}%</span>
              <RankBadge rank={zone.oppRank} opponent={opponent} />
            </span>
          </div>
          <div className="mt-1.5">
            <ShareBar share={zone.share} rank={zone.oppRank} />
          </div>
        </li>
      ))}
    </ul>
  );
}
