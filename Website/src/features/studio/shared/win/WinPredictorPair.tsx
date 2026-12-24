import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatOdds, formatWinPercent } from "@/lib/research/odds";
import type { WinPredictor, WinPredictorSide } from "@/lib/research/studio/mockupWin";
import { RankedName } from "../RankedName";
import { pairAccents } from "../teamAccent";
import { WinRing } from "../WinRing";

/** Both clubs' win chance as a ring between them. A selected club's chance is filled. */
export function WinPredictorPair({ reading, selected }: { reading: WinPredictor; selected: "away" | "home" | null }) {
  const colors = pairAccents(reading.away.team, reading.home.team, reading.focus);
  const focus = reading[reading.focus];
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      <Club side={reading.away} venue="Away" selected={selected === "away"} />
      <WinRing
        awayShare={reading.away.share}
        homeShare={reading.home.share}
        awayColor={colors.away}
        homeColor={colors.home}
        figure={formatWinPercent(focus.percent)}
        caption={`${focus.team.abbr} win`}
        label={`${reading.away.team.abbr} ${formatWinPercent(reading.away.percent)}, ${reading.home.team.abbr} ${formatWinPercent(reading.home.percent)}`}
      />
      <Club side={reading.home} venue="Home" selected={selected === "home"} />
    </div>
  );
}

export function Club({
  side,
  venue,
  selected,
  onRaised = false,
}: {
  side: WinPredictorSide;
  /** Away or Home. Left off at a neutral site, so neither club is called the host. */
  venue?: "Away" | "Home";
  selected: boolean;
  /** The pair sits on a raised block, so the chance chip uses the darker card fill. */
  onRaised?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <TeamLogo team={side.team} className="size-8!" />
      <p className="text-label font-semibold text-fg">
        <RankedName rank={side.rank} name={side.team.abbr} />
      </p>
      {venue ? <p className="text-caption text-fg-subtle">{venue}</p> : null}
      <p
        className={cn(
          "mt-1 rounded-md px-2 py-0.5 text-body font-semibold tabular-nums whitespace-nowrap",
          selected ? "bg-selected text-selected-fg" : onRaised ? "bg-active text-fg" : "bg-raised text-fg",
        )}
      >
        {formatWinPercent(side.percent)}
      </p>
      <p className="text-caption tabular-nums text-fg-muted">ML {formatOdds(side.price)}</p>
    </div>
  );
}
