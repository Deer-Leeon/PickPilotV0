import { TeamLogo } from "@/components/media/TeamLogo";
import { SideScroller } from "@/components/ui/SideScroller";
import { cn } from "@/lib/cn";
import { formatGamesBehind, formatStreak, formatWinPct } from "@/lib/format";
import type { ConferenceRow, ConferenceTable as Table } from "@/lib/research/studio/conferenceTable";
import { fieldLabel, nested } from "./styles";

/** From 448px of card each figure keeps a fixed column, so the club's name takes the spare width. */
const FIGURES = ["W", "L", "PCT", "GB", "STRK"] as const;

/**
 * One conference: rank, club, wins, losses, percentage, games behind and streak.
 * The selected club is filled; the other club in the game takes a quieter fill.
 * A club that has not played shows blanks, never zeroes.
 */
export function ConferenceTable({ table, selectedAbbr }: { table: Table; selectedAbbr: string | null }) {
  return (
    <div className={cn(nested, "@container min-w-0 p-3")}>
      <SideScroller>
        <table className="w-full border-separate border-spacing-y-0.5 text-label">
          <caption className="pb-2 text-left text-body font-semibold text-fg">{table.conference}</caption>
          <thead>
            <tr className={fieldLabel}>
              <th scope="col" className="w-7 px-1.5 text-left font-medium">
                <span className="sr-only">Rank</span>#
              </th>
              <th scope="col" className="px-1.5 text-left font-medium">
                Team
              </th>
              {FIGURES.map((label) => (
                <th key={label} scope="col" className="px-1.5 text-right font-medium @md:w-14">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <Row key={row.team.id} row={row} selected={row.team.abbr === selectedAbbr} />
            ))}
          </tbody>
        </table>
      </SideScroller>
    </div>
  );
}

function Row({ row, selected }: { row: ConferenceRow; selected: boolean }) {
  const figures = [
    row.wins,
    row.losses,
    row.pct === null ? null : formatWinPct(row.pct),
    row.gamesBehind === null ? null : formatGamesBehind(row.gamesBehind),
    row.streak ? formatStreak(row.streak) : null,
  ];
  return (
    <tr
      className={cn(
        "tabular-nums",
        selected ? "bg-selected font-semibold text-selected-fg" : row.inGame ? "bg-tint font-semibold text-fg" : "font-normal text-fg-soft",
      )}
    >
      <td className={cn("rounded-l-lg px-1.5 py-1.5", selected ? "text-selected-fg" : "text-fg-muted")}>{row.rank}</td>
      <th scope="row" className="px-1.5 py-1.5 text-left font-[inherit]">
        <span className="flex items-center gap-2">
          <TeamLogo team={row.team} className="size-5!" />
          <span>{row.team.abbr}</span>
          <span className="hidden @md:inline">{row.team.nickname}</span>
        </span>
      </th>
      {figures.map((figure, index) => (
        <td key={FIGURES[index]} className={cn("px-1.5 py-1.5 text-right", index === figures.length - 1 && "rounded-r-lg")}>
          {figure}
        </td>
      ))}
    </tr>
  );
}
