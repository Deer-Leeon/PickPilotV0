"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { GameRoster, InjuryReportEntry, InjuryStatus } from "@/data/types";

const STATUS_TONE: Record<InjuryStatus, BadgeTone> = {
  OUT: "bad",
  DOUBTFUL: "bad",
  QUESTIONABLE: "warn",
  PROBABLE: "neutral",
};

interface CourtInjuriesProps {
  away: GameRoster;
  home: GameRoster;
}

/** Both injury reports, in the court's place. A missing note is left off. */
export function CourtInjuries({ away, home }: CourtInjuriesProps) {
  return (
    <section className="@container flex h-full min-h-64 flex-col overflow-y-auto rounded-xl border border-white/10 bg-[#11141B]/85 p-3">
      <div className="grid grid-cols-1 gap-3 @min-[36rem]:grid-cols-2">
        <TeamReport roster={away} tone="away" />
        <TeamReport roster={home} tone="home" />
      </div>
    </section>
  );
}

function TeamReport({ roster, tone }: { roster: GameRoster; tone: "away" | "home" }) {
  return (
    <div className="rounded-lg bg-white/[0.03] px-3 py-2.5">
      <h3 className={tone === "away" ? "font-mono text-[10px] tracking-[0.16em] text-amber-300 uppercase" : "font-mono text-[10px] tracking-[0.16em] text-emerald-300 uppercase"}>
        {roster.team.fullName}
      </h3>
      {roster.injuries.length === 0 ? (
        <p className="mt-3 font-mono text-[11px] text-warm-muted">No injuries reported. Every {roster.team.nickname} player is expected to be available.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {roster.injuries.map((entry) => (
            <InjuryRow key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}

function InjuryRow({ entry }: { entry: InjuryReportEntry }) {
  return (
    <li className="flex items-center gap-2 rounded-lg bg-black/20 px-2 py-1.5">
      <PlayerAvatar name={entry.playerName} headshotKey={entry.headshotKey} className="size-9" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-white">
          {entry.playerName} <span className="font-normal text-warm-muted">{entry.position}</span>
        </div>
        <p className="text-xs leading-relaxed text-warm-muted">
          {entry.injury}
          {entry.impactNote ? ` · ${entry.impactNote}` : ""}
        </p>
      </div>
      <Badge tone={STATUS_TONE[entry.status]} className="px-2 py-1 text-[10px]">
        {entry.status}
      </Badge>
    </li>
  );
}
