import { formatWinPercent } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { WinPredictor } from "@/lib/research/studio/mockupWin";
import type { MockupRestClub } from "@/lib/research/studio/teamRest";
import { RestMeter } from "../shared/health/RestPair";
import { fieldLabel } from "../shared/styles";
import { matchupAccents } from "../shared/teamAccent";
import { Club } from "../shared/win/WinPredictorPair";
import { WinRing } from "../shared/WinRing";

/**
 * Each club's win chance around the ring, then each club's rest and last eight
 * days in its own panel. The panels sit side by side once the card is wide enough.
 */
export function WinHealthPair({
  reading,
  rest,
  neutral = false,
}: {
  reading: WinPredictor;
  rest: readonly [MockupRestClub, MockupRestClub];
  /** True at a saved neutral site, so neither club is labelled Away or Home. */
  neutral?: boolean;
}) {
  const colors = matchupAccents(reading.away.team, reading.home.team);
  const focus = reading[reading.focus];
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3">
        <Club side={reading.away} venue={neutral ? undefined : "Away"} selected={false} onRaised />
        <WinRing
          awayShare={reading.away.share}
          homeShare={reading.home.share}
          awayColor={colors.away}
          homeColor={colors.home}
          figure={formatWinPercent(focus.percent)}
          caption={`${focus.team.abbr} win`}
          label={`${reading.away.team.abbr} ${formatWinPercent(reading.away.percent)}, ${reading.home.team.abbr} ${formatWinPercent(reading.home.percent)}`}
        />
        <Club side={reading.home} venue={neutral ? undefined : "Home"} selected={false} onRaised />
      </div>
      <p className="mt-3 text-caption text-fg-subtle">Win chance from the moneyline, with the vig taken out.</p>
      <div {...flashKey(standOutTargets.rest)} className="mt-5">
        <p className={fieldLabel}>Rest</p>
        <div className="mt-2 grid gap-3 @2xl:grid-cols-2">
          <RestMeter club={rest[0]} />
          <RestMeter club={rest[1]} />
        </div>
        <p className="mt-2 text-caption text-fg-subtle">A filled day is a game.</p>
      </div>
    </div>
  );
}
