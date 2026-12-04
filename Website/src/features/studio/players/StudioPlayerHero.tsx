"use client";

import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { Term } from "@/components/ui/Term";
import type { PlayerResearch } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatAverage, formatRecord, formatTipTime } from "@/lib/format";
import { explain, explainStat, type Definition } from "@/lib/glossary";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { buildStatStrip } from "@/lib/research/view";
import { noteNamesPlayer } from "@/lib/research/studio/boostMatch";
import { seasonMeans } from "@/lib/research/studio/studioPlayer";
import { ResearchMatchupLink } from "@/components/research/ResearchMatchupLink";
import { TonightChips } from "@/components/research/TonightChips";
import { useMatchupHref } from "../shared/useMatchupHref";
import { card, fieldLabel, pageTitle } from "../shared/styles";

/** The selected player's team, matchup, season line, and stored boost. */
export function StudioPlayerHero({ league, research, date }: { league: string; research: PlayerResearch; date?: string }) {
  const { player, team, opponent, game, isHome, gameLog, teammateOut } = research;
  const matchupHref = useMatchupHref(league);
  const side = isHome ? game.home : game.away;
  const means = seasonMeans(gameLog);
  const volume = buildStatStrip(gameLog, gameLog);
  const usg = volume.find((stat) => stat.key === "usg")?.value ?? null;
  const fga = volume.find((stat) => stat.key === "fga")?.value ?? null;
  const boost = teammateOut?.impactNote && noteNamesPlayer(teammateOut.impactNote, player.name) ? teammateOut.impactNote : null;
  const stats: { key: string; value: string; term: Definition }[] = [
    ...(means
      ? [
          { key: "pts", value: formatAverage(means.pts), term: explainStat("PTS") },
          { key: "reb", value: formatAverage(means.reb), term: explainStat("REB") },
          { key: "ast", value: formatAverage(means.ast), term: explainStat("AST") },
          { key: "min", value: formatAverage(means.min), term: explain("MIN") },
        ]
      : []),
    ...(usg !== null ? [{ key: "usg", value: `${formatAverage(usg)}%`, term: explain("USG") }] : []),
    ...(fga !== null ? [{ key: "fga", value: formatAverage(fga), term: explain("FGA") }] : []),
  ];
  return (
    <section {...flashKey(standOutTargets.hero)} className={cn(card, "@container p-4")}>
      <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className="flex shrink-0 items-center gap-2.5">
            <span aria-hidden="true" className="h-8 w-1 shrink-0 rounded-full" style={{ background: team.color }} />
            <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-12!" />
          </span>
          <div className="min-w-0">
            <h1 className={pageTitle}>{player.name}</h1>
            <p className="mt-1 text-body text-fg-muted">
              {player.position} · {team.fullName} ({formatRecord(side.record)}) · {isHome ? "vs" : "@"} {opponent.fullName} · {formatTipTime(game.startsAt)}
              {game.network ? ` · ${game.network}` : ""}
            </p>
            {boost ? (
              <p {...flashKey(standOutTargets.teammate)} className="mt-2 inline-flex rounded-full bg-good/15 px-2.5 py-0.5 text-label font-medium text-good-fg">
                {boost}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-3 @3xl:items-end">
          {stats.length > 0 ? (
            <dl className="flex flex-wrap gap-x-5 gap-y-2 @3xl:justify-end">
              {stats.map((stat) => (
                <div key={stat.key} className="flex flex-col @3xl:items-end">
                  <dt className={fieldLabel}>
                    <Term term={stat.term.term} definition={stat.term.definition} />
                  </dt>
                  <dd className="text-name font-semibold text-fg tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 @3xl:justify-end">
            <TonightChips research={research} />
            <ResearchMatchupLink href={matchupHref(game, date)} />
          </div>
        </div>
      </div>
    </section>
  );
}
