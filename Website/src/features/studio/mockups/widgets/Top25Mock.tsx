import { TeamLogo } from "@/components/media/TeamLogo";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { formatRecord, formatWeekdayDate } from "@/lib/format";
import type { MockupTop25, MockupTop25Club, Top25Tiles, WinLoss } from "@/lib/research/studio/mockupTop25";

/** Both clubs' record against AP Top 25 opponents, with the rank that week. */
export function Top25Mock({ row }: { row: MockupTop25 | undefined }) {
  if (!row?.away || !row.home || !row.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  return (
    <div className="mt-5">
      <div className="grid gap-4 @3xl:grid-cols-2">
        <Club club={row.away} selected={row.side === "away"} />
        <Club club={row.home} selected={row.side === "home"} />
      </div>
      <p className="mt-4 text-caption text-fg-faint">
        {row.away.team.abbr} @ {row.home.team.abbr} · {formatWeekdayDate(row.gameDate)}
      </p>
    </div>
  );
}

function Club({ club, selected }: { club: MockupTop25Club; selected: boolean }) {
  return (
    <div className="@container min-w-0">
      <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
        <TeamLogo team={club.team} className="size-7!" />
        <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <span data-fit="name">{club.team.nickname}</span>
        </p>
        {club.rank != null ? <Badge tone="neutral">{`AP #${club.rank}`}</Badge> : null}
      </div>
      <Tiles tiles={club.tiles} />
      {club.games.length === 0 ? (
        <p className="mt-3 text-body text-fg-muted">No games against a Top 25 opponent.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {club.games.map((game) => (
            <li key={`${game.opponentAbbr}-${game.rank}-${game.score}-${game.opponentScore}`} className="flex items-baseline justify-between gap-3 rounded-lg bg-raised px-3 py-2">
              <span className="min-w-0 wrap-break-word text-body text-fg">
                <span data-fit="name">{game.opponentName}</span>
                <span className="ml-1.5 text-caption text-fg-muted">#{game.rank}</span>
              </span>
              <span className="shrink-0 text-label tabular-nums text-fg">
                {game.score}–{game.opponentScore}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Tiles({ tiles }: { tiles: Top25Tiles }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 @xl:grid-cols-4">
      <Top25Tile label="vs Top 25" value={recordText(tiles.top25)} />
      <Top25Tile label="vs unranked" value={recordText(tiles.unranked)} />
      <Top25Tile
        label="Best win"
        value={tiles.bestWin ? `#${tiles.bestWin.rank} ${tiles.bestWin.opponentName} · ${tiles.bestWin.score}–${tiles.bestWin.opponentScore}` : "No ranked wins"}
      />
      <Top25Tile label="Overall" value={recordText(tiles.overall)} />
    </div>
  );
}

function Top25Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-raised px-3 py-2">
      <p className="text-caption font-medium text-fg-subtle">{label}</p>
      <p className="mt-0.5 wrap-break-word text-body font-semibold tabular-nums text-fg">{value}</p>
    </div>
  );
}

function recordText(record: WinLoss | null): string {
  return record ? formatRecord(record) : "No games";
}
