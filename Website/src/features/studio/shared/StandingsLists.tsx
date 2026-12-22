import { TeamLogo } from "@/components/media/TeamLogo";
import type { TeamRecord } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import { conferencePlace, type MockupStandingClub } from "@/lib/research/studio/mockupStandings";
import { RankedName } from "./RankedName";

/** Both clubs' conference rank, record, home, and road. */
export function StandingsLists({
  away,
  home,
  selected,
}: {
  away: MockupStandingClub;
  home: MockupStandingClub;
  /** The club to mark, when one side is the subject. Null marks neither. */
  selected: "away" | "home" | null;
}) {
  return (
    <div className="grid gap-4 @3xl:grid-cols-2">
      <Club key={away.team.id} club={away} selected={selected === "away"} />
      <Club key={home.team.id} club={home} selected={selected === "home"} />
    </div>
  );
}

function Club({ club, selected }: { club: MockupStandingClub; selected: boolean }) {
  const place = conferencePlace(club.conferenceRank, club.conference);
  const missing = place === null && club.record === null && club.home === null && club.road === null;
  return (
    <div className="@container min-w-0">
      <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
        <TeamLogo team={club.team} className="size-7!" />
        <p className={cn("min-w-0 flex-1 basis-32 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <RankedName rank={club.rank} name={club.team.nickname} />
        </p>
        {place ? (
          <p className={cn("ml-auto text-body font-semibold", selected ? "text-selected-fg" : "text-fg")}>{place}</p>
        ) : null}
      </div>
      {missing ? (
        <p className="mt-3 text-body text-fg-muted">No finished games before this one.</p>
      ) : (
        <dl className="mt-3 grid grid-cols-3 gap-2">
          <Figure label="Record" record={club.record} />
          <Figure label="Home" record={club.home} />
          <Figure label="Road" record={club.road} />
        </dl>
      )}
    </div>
  );
}

function Figure({ label, record }: { label: string; record: TeamRecord | null }) {
  return (
    <div className="rounded-lg bg-raised px-3 py-2">
      <dt className="text-caption font-medium text-fg-muted">{label}</dt>
      <dd className="mt-0.5 text-body font-semibold tabular-nums text-fg">{record ? formatRecord(record) : null}</dd>
    </div>
  );
}
