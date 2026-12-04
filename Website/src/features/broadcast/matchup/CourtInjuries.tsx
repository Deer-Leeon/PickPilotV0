"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import type { GameRoster, InjuryReportEntry, InjuryStatus } from "@/data/types";
import { byAvailability, INJURY_STATUS_LABELS } from "@/lib/research/availability";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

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

/** Both teams' injury reports side by side, the players ruled out first. A missing note is left off. */
export function CourtInjuries({ away, home }: CourtInjuriesProps) {
  return (
    <section aria-label="Injuries" className="grid grid-cols-1 gap-3 p-3 @3xl:grid-cols-2">
      <TeamReport roster={away} />
      <TeamReport roster={home} />
    </section>
  );
}

function TeamReport({ roster }: { roster: GameRoster }) {
  return (
    <div {...flashKey(standOutTargets.team(roster.team.id))} className="rounded-xl bg-card px-3 py-3">
      <h3 className="flex items-center gap-2 text-body font-semibold text-fg">
        <TeamLogo team={roster.team} className="size-6" />
        {roster.team.fullName}
      </h3>
      {roster.injuries.length === 0 ? (
        <p className="mt-3 text-label text-fg-muted">No injuries reported. Every {roster.team.nickname} player is expected to be available.</p>
      ) : (
        <ul className="mt-3 space-y-1.5">
          {byAvailability(roster.injuries).map((entry) => (
            <InjuryRow key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}

function InjuryRow({ entry }: { entry: InjuryReportEntry }) {
  return (
    <li {...flashKey(standOutTargets.injury(entry.id))} className="flex items-center gap-2 rounded-lg bg-inset px-2 py-1.5">
      <PlayerAvatar name={entry.playerName} headshotKey={entry.headshotKey} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="text-body font-medium text-fg">
          {entry.playerName} <span className="font-normal text-fg-muted">{entry.position}</span>
        </p>
        <p className="text-label leading-relaxed text-fg-muted">
          {entry.injury}
          {entry.impactNote ? ` · ${entry.impactNote}` : ""}
        </p>
      </div>
      <Badge tone={STATUS_TONE[entry.status]} className="shrink-0 px-2 py-1 text-caption">
        {INJURY_STATUS_LABELS[entry.status]}
      </Badge>
    </li>
  );
}
