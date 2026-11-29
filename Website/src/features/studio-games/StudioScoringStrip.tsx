import type { Game, GameLineOffer, StatWindow } from "@/data/types";
import { formatAverage, formatRecord } from "@/lib/format";
import { studioAccent } from "./studioAccent";
import { studioDisplay } from "./StudioParts";
import type { StudioTeamSlice } from "./studioDuel";
import { cn } from "@/lib/cn";

/** Stored scoring, the posted total, pace, and the records. */
export function StudioScoringStrip({
  game,
  awayTeam,
  homeTeam,
  sample,
  spread,
}: {
  game: Game;
  awayTeam: StudioTeamSlice;
  homeTeam: StudioTeamSlice;
  sample: StatWindow;
  spread: readonly GameLineOffer[];
}) {
  const away = awayTeam.profile[sample];
  const home = homeTeam.profile[sample];
  const awayPts = away.offense.pts;
  const homePts = home.offense.pts;
  const awayAllowed = away.defense.pts;
  const homeAllowed = home.defense.pts;
  const combined = awayPts.value + homePts.value;
  const pace = (away.offense.pace.value + home.offense.pace.value) / 2;
  const totalLine = game.markets.total.over.line;
  const awayAts = atsRecord(spread, "away");
  const homeAts = atsRecord(spread, "home");
  return (
    <section className="mt-2 shrink-0 rounded-xl border border-white/[0.08] bg-[#131720] px-4 pt-3 pb-4">
      <h2 className={cn(studioDisplay, "text-[16px] leading-none font-bold text-white uppercase")}>Scoring matchup & team splits</h2>
      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Clash
          offenseName={game.away.team.abbr}
          offense={awayPts}
          defenseName={game.home.team.abbr}
          defense={homeAllowed}
          offenseColor={studioAccent(game.away.team)}
          defenseColor={studioAccent(game.home.team)}
        />
        <Clash
          offenseName={game.home.team.abbr}
          offense={homePts}
          defenseName={game.away.team.abbr}
          defense={awayAllowed}
          offenseColor={studioAccent(game.home.team)}
          defenseColor={studioAccent(game.away.team)}
        />
        <div className="min-w-0 text-[12px] text-zinc-200 tabular-nums">
          <p className="text-[10px] tracking-[0.14em] text-zinc-500 uppercase">Game environment & record</p>
          <p className="mt-2">
            {formatAverage(combined)} avg
            {totalLine !== null ? ` vs ${formatAverage(totalLine)} O/U` : ""}
            {` · Pace ${formatAverage(pace)}`}
          </p>
          <p className="mt-1">
            {recordLine(game.away.team.abbr, formatRecord(game.away.record), awayAts)}
            <span className="text-zinc-500"> · </span>
            {recordLine(game.home.team.abbr, formatRecord(game.home.record), homeAts)}
          </p>
        </div>
      </div>
    </section>
  );
}

function Clash({
  offenseName,
  offense,
  defenseName,
  defense,
  offenseColor,
  defenseColor,
}: {
  offenseName: string;
  offense: { value: number; rank: number };
  defenseName: string;
  defense: { value: number; rank: number };
  offenseColor: string;
  defenseColor: string;
}) {
  const sum = offense.value + defense.value;
  return (
    <div className="text-[12px] text-zinc-200 tabular-nums">
      <p>
        {offenseName} Offense ({formatAverage(offense.value)} PPG · #{offense.rank})
      </p>
      <p className="text-zinc-400">
        vs {defenseName} Defense ({formatAverage(defense.value)} Allowed · #{defense.rank})
      </p>
      {sum > 0 ? (
        <div className="mt-2 flex h-1 overflow-hidden rounded-full bg-white/10">
          <span style={{ width: `${(offense.value / sum) * 100}%`, background: offenseColor }} />
          <span style={{ width: `${(defense.value / sum) * 100}%`, background: defenseColor }} />
        </div>
      ) : null}
    </div>
  );
}

function recordLine(abbr: string, record: string, ats: string | null): string {
  return ats ? `${abbr} ${record} (${ats})` : `${abbr} ${record}`;
}

function atsRecord(spread: readonly GameLineOffer[], side: "away" | "home"): string | null {
  const offer = spread.find((entry) => entry.side === side);
  if (!offer || offer.trend.wins + offer.trend.losses <= 0) return null;
  return `${offer.trend.wins}-${offer.trend.losses} ATS`;
}
