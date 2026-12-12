import { GradeBadge } from "@/components/ui/Badge";
import type { GameRoster, RotationPlayer } from "@/data/types";
import { cn } from "@/lib/cn";
import { lastName } from "@/lib/format";
import { sameDuel, type SelectedDuel } from "@/lib/research/broadcast/duel";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";

const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

/** The five starting duels under a court too small to tap. A row opens the same duel as its pair of tokens. */
export function CourtDuelList({
  away,
  home,
  selected,
  onSelect,
}: {
  away: GameRoster;
  home: GameRoster;
  selected: SelectedDuel | null;
  onSelect: (selection: SelectedDuel) => void;
}) {
  return (
    <ul aria-label="Starting duels" className="flex flex-col gap-1">
      <li aria-hidden="true" className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] gap-3 px-3 text-caption font-medium text-fg-subtle">
        <span />
        <span>{away.team.abbr}</span>
        <span className="text-right">{home.team.abbr}</span>
      </li>
      {POSITIONS.map((position, index) => {
        const selection: SelectedDuel = { type: "starter", index };
        const active = selected !== null && sameDuel(selected, selection);
        return (
          <li key={position}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(selection)}
              className={cn(
                "grid min-h-11 w-full grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 rounded-lg px-3 text-left text-label transition-colors",
                active ? "bg-active text-fg" : "bg-inset text-fg-soft hover:bg-tint active:bg-tint",
              )}
            >
              <span className="text-caption font-semibold text-fg-muted">{position}</span>
              <Starter entry={away.starters[index]} />
              <Starter entry={home.starters[index]} end />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Starter({ entry, end = false }: { entry: RotationPlayer | undefined; end?: boolean }) {
  if (!entry) return <span className={cn("text-fg-muted", end && "text-right")}>No starter</span>;
  return (
    <span {...flashKey(standOutTargets.player(entry.player.id))} className={cn("flex min-w-0 items-center gap-2", end && "flex-row-reverse")}>
      <span className="min-w-0 break-words font-medium text-fg">{lastName(entry.player.name)}</span>
      {entry.featuredProp?.grade ? <GradeBadge grade={entry.featuredProp.grade} className="shrink-0" /> : null}
    </span>
  );
}
