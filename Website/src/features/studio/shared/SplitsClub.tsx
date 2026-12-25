import { TeamLogo } from "@/components/media/TeamLogo";
import type { TeamRecord } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatRecord } from "@/lib/format";
import type { MockupSplitsClub, Venue } from "@/lib/research/studio/mockupSplits";
import { RankedName } from "./RankedName";
import { teamAccent } from "./teamAccent";

const VENUES: readonly { venue: Venue; label: string }[] = [
  { venue: "home", label: "Home" },
  { venue: "road", label: "Road" },
  { venue: "neutral", label: "Neutral" },
];

/** One club's home, road, and neutral records and points per game. */
export function SplitsClub({ club, selected = false, named = true }: { club: MockupSplitsClub; selected?: boolean; named?: boolean }) {
  const best = Math.max(0, ...VENUES.map(({ venue }) => club.points[venue] ?? 0));
  const color = teamAccent(club.team);
  return (
    <div className="@container min-w-0">
      {named ? (
        <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
          <TeamLogo team={club.team} className="size-7!" />
          <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
            <RankedName rank={club.rank} name={club.team.nickname} />
          </p>
        </div>
      ) : null}
      <div className={named ? "mt-3 space-y-2" : "space-y-2"}>
        {VENUES.map(({ venue, label }) => (
          <VenueRow key={venue} label={label} record={club[venue]} points={club.points[venue]} best={best} color={color} />
        ))}
      </div>
    </div>
  );
}

/** One venue: its record, the club's points per game there, and a bar against the club's best venue. */
function VenueRow({ label, record, points, best, color }: { label: string; record: TeamRecord | null; points: number | null; best: number; color: string }) {
  return (
    <div className="rounded-lg bg-raised px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-label text-fg">
          <span className="font-medium">{label}</span>
          <span className="ml-1.5 tabular-nums text-fg-muted">{record ? formatRecord(record) : "No games"}</span>
        </p>
        <p className="shrink-0 text-body font-semibold tabular-nums text-fg">
          {points === null ? <span className="text-label font-normal text-fg-muted">No games</span> : points.toFixed(1)}
        </p>
      </div>
      {points !== null && best > 0 ? (
        <div className="mt-1.5 h-2 rounded-full bg-tint" aria-hidden="true">
          <div className="h-full rounded-full" style={{ width: `${(points / best) * 100}%`, backgroundColor: color }} />
        </div>
      ) : null}
      {points !== null ? <p className="mt-1 text-caption text-fg-subtle">Points per game</p> : null}
    </div>
  );
}
