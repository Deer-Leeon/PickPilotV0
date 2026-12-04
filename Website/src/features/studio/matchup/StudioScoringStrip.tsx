import type { Game, GameLineOffer, StatWindow } from "@/data/types";
import { formatAverage, formatRecord } from "@/lib/format";
import { teamAccent } from "../shared/teamAccent";
import { card, fieldLabel, sectionTitle } from "../shared/styles";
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
    <section className={cn(card, "@container shrink-0 p-5")}>
      <h3 className={sectionTitle}>Scoring matchup</h3>
      <div className="mt-3 grid grid-cols-1 gap-5 @3xl:grid-cols-3">
        <Clash
          offenseName={game.away.team.abbr}
          offense={awayPts}
          defenseName={game.home.team.abbr}
          defense={homeAllowed}
          offenseColor={teamAccent(game.away.team)}
          defenseColor={teamAccent(game.home.team)}
        />
        <Clash
          offenseName={game.home.team.abbr}
          offense={homePts}
          defenseName={game.away.team.abbr}
          defense={awayAllowed}
          offenseColor={teamAccent(game.home.team)}
          defenseColor={teamAccent(game.away.team)}
        />
        <div className="min-w-0 text-body text-fg-soft tabular-nums">
          <p className={fieldLabel}>Game pace and records</p>
          <p className="mt-2">
            {formatAverage(combined)} points a game combined
            {totalLine !== null ? `, total set at ${formatAverage(totalLine)}` : ""}
          </p>
          <p className="mt-1">
            Pace {formatAverage(pace)}
          </p>
          <p className="mt-1">
            <span className="whitespace-nowrap">{recordLine(game.away.team.abbr, formatRecord(game.away.record), awayAts)}</span>
            <span className="text-fg-subtle"> · </span>
            <span className="whitespace-nowrap">{recordLine(game.home.team.abbr, formatRecord(game.home.record), homeAts)}</span>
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
    <div className="text-body text-fg-soft tabular-nums">
      <p>
        <span className="font-semibold text-fg">{offenseName} offense</span> · {formatAverage(offense.value)} scored · #{offense.rank}
      </p>
      <p className="mt-0.5 text-fg-muted">
        vs {defenseName} defense · {formatAverage(defense.value)} allowed · #{defense.rank}
      </p>
      {sum > 0 ? (
        <div className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-inset">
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
