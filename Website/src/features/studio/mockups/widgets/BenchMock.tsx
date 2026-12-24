import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatWeekdayDate } from "@/lib/format";
import { formatShare, type BenchShare, type MockupBench, type MockupBenchClub } from "@/lib/research/studio/mockupBench";
import { RankedName } from "../../shared/RankedName";
import { fieldLabel } from "../../shared/styles";

/** Both clubs' starters against the bench, then the bench names by minutes. */
export function BenchMock({ row }: { row: MockupBench | undefined }) {
  if (!row?.gameDate || (!row.away && !row.home)) {
    return <p className="mt-5 text-body text-fg-muted">No saved box for this club&apos;s latest final.</p>;
  }
  return (
    <div className="mt-5">
      <div className="grid gap-4 @3xl:grid-cols-2">
        {row.away ? <Club club={row.away} selected={row.side === "away"} /> : <p className="text-body text-fg-muted">No saved box for this club&apos;s latest final.</p>}
        {row.home ? <Club club={row.home} selected={row.side === "home"} /> : <p className="text-body text-fg-muted">No saved box for this club&apos;s latest final.</p>}
      </div>
      <p className="mt-4 text-caption text-fg-faint">{formatWeekdayDate(row.gameDate)}</p>
    </div>
  );
}

function Club({ club, selected }: { club: MockupBenchClub; selected: boolean }) {
  return (
    <div className="@container min-w-0">
      <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
        <TeamLogo team={club.team} className="size-7!" />
        <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <RankedName rank={club.rank} name={club.team.nickname} />
        </p>
      </div>
      <p className="mt-2 text-caption text-fg-muted">
        {club.startersFrom === "flag"
          ? "Starters from the saved flag"
          : club.startersFrom === "tape"
            ? "Starters from the opening floor"
            : "Starters are the five with the most minutes"}
      </p>
      <ShareRow label="Starters" share={club.starters} />
      <ShareRow label="Bench" share={club.bench} />
      <p className={cn(fieldLabel, "mt-3")}>Bench by minutes</p>
      {club.names.length === 0 ? (
        <p className="mt-1 text-body text-fg-muted">No bench minutes were saved.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {club.names.map((player) => (
            <li key={player.name} className="flex items-baseline justify-between gap-3">
              <span data-fit="name" className="min-w-0 wrap-break-word text-body text-fg">
                {player.name}
              </span>
              <span className="shrink-0 text-label tabular-nums text-fg-muted">{player.min === null ? "—" : `${player.min}`}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ShareRow({ label, share }: { label: string; share: BenchShare }) {
  return (
    <div className="mt-2 rounded-lg bg-raised px-3 py-2">
      <p className="text-label font-medium text-fg">{label}</p>
      <dl className="mt-1 grid grid-cols-4 gap-2">
        <Figure label="MIN" value={formatShare(share.min)} />
        <Figure label="PTS" value={formatShare(share.pts)} />
        <Figure label="REB" value={formatShare(share.reb)} />
        <Figure label="AST" value={formatShare(share.ast)} />
      </dl>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-caption text-fg-muted">{label}</dt>
      <dd className="text-body font-semibold tabular-nums text-fg">{value ?? "—"}</dd>
    </div>
  );
}
