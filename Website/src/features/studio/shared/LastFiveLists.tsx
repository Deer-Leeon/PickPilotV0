import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { formatSpread } from "@/lib/research/odds";
import type { MockupLastFiveClub, MockupLastFiveGame } from "@/lib/research/studio/mockupLastFive";
import { RankedName } from "./RankedName";

/** Both clubs' last five: opponent, result and score, and whether they covered. */
export function LastFiveLists({
  away,
  home,
  selected,
  onRaised = false,
}: {
  away: MockupLastFiveClub;
  home: MockupLastFiveClub;
  /** The club to mark, when one side is the subject. Null marks neither. */
  selected: "away" | "home" | null;
  /** Rows sit on a raised card, so they use the darker card fill. */
  onRaised?: boolean;
}) {
  return (
    <div className="grid gap-3 @2xl:grid-cols-2">
      <LastFiveClub key={away.team.id} club={away} selected={selected === "away"} onRaised={onRaised} />
      <LastFiveClub key={home.team.id} club={home} selected={selected === "home"} onRaised={onRaised} />
    </div>
  );
}

/** One club's last five. `named` is off when the column already names the club. */
export function LastFiveClub({
  club,
  selected = false,
  onRaised,
  named = true,
  empty = "No finished games before this one.",
}: {
  club: MockupLastFiveClub;
  selected?: boolean;
  onRaised: boolean;
  named?: boolean;
  empty?: string;
}) {
  return (
    <div className="@container min-w-0">
      {named ? (
        <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1", selected && "bg-selected text-selected-fg")}>
          <TeamLogo team={club.team} className="size-7!" />
          <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
            <RankedName rank={club.rank} name={club.team.nickname} />
          </p>
          {club.record ? (
            <p className={cn("shrink-0 text-body font-semibold tabular-nums whitespace-nowrap", selected ? "text-selected-fg" : "text-fg")}>
              {club.record.hits}–{club.record.misses}
              <span className={cn("ml-1.5 text-caption font-medium", selected ? "text-selected-fg" : "text-fg-muted")}>ATS</span>
            </p>
          ) : null}
        </div>
      ) : club.record ? (
        <p className="px-2 text-body font-semibold tabular-nums text-fg">
          {club.record.hits}–{club.record.misses}
          <span className="ml-1.5 text-caption font-medium text-fg-muted">ATS</span>
        </p>
      ) : null}
      {club.games.length === 0 ? (
        <p className="mt-2 text-body text-fg-muted">{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {club.games.map((game) => (
            <GameRow key={`${game.date}-${game.id}`} game={game} onRaised={onRaised} />
          ))}
        </ul>
      )}
    </div>
  );
}

function GameRow({ game, onRaised }: { game: MockupLastFiveGame; onRaised: boolean }) {
  const cover = coverOf(game);
  return (
    <li
      className={cn(
        "flex flex-col gap-0.5 rounded-lg px-2.5 py-1.5 @md:flex-row @md:items-baseline @md:justify-between @md:gap-3",
        onRaised ? "bg-card" : "bg-raised",
      )}
    >
      <span className="text-body text-fg">
        <span className="text-fg-muted">{formatShortDate(game.date)}</span> {game.atHome ? "vs" : "@"} {game.opponentAbbr}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-body tabular-nums">
        <span data-fit="line" className="whitespace-nowrap text-fg">
          {game.result ? (
            <>
              <span aria-hidden="true" className={cn("mr-1.5 font-semibold", game.result === "win" ? "text-good-fg" : "text-bad-fg")}>
                {game.result === "win" ? "W" : "L"}
              </span>
              <span className="sr-only">{game.result === "win" ? "Win" : "Loss"} </span>
            </>
          ) : null}
          {game.score}–{game.opponentScore}
        </span>
        {game.spread !== null ? (
          <span data-fit="price" className="whitespace-nowrap text-fg-muted">
            {formatSpread(game.spread)}
          </span>
        ) : null}
        <span className={cn("whitespace-nowrap rounded-md px-1.5 py-0.5 text-caption font-medium", cover.tone)}>
          {cover.label}
          {cover.spread ? <span className="sr-only"> the spread</span> : null}
        </span>
      </span>
    </li>
  );
}

/** Spread result as a quiet chip, so it does not read as the win or the loss. */
function coverOf(game: MockupLastFiveGame): { label: string; tone: string; spread: boolean } {
  if (game.mark === "hit") return { label: "ATS covered", tone: "bg-control text-fg", spread: true };
  if (game.mark === "miss") return { label: "ATS missed", tone: "bg-tint text-fg-muted", spread: true };
  if (game.mark === "push") return { label: "ATS push", tone: "bg-tint text-fg-muted", spread: true };
  return { label: "No line", tone: "text-fg-subtle", spread: false };
}
