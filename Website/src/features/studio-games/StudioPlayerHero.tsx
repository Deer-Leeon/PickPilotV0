import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import type { PlayerResearch } from "@/data/types";
import { formatAverage, formatRecord, formatTipTime } from "@/lib/format";
import { buildStatStrip } from "@/lib/research/view";
import { routes } from "@/lib/routes";
import { noteNamesPlayer } from "./boostMatch";
import { seasonMeans } from "./studioPlayer";
import { studioDisplay } from "./StudioParts";
import { cn } from "@/lib/cn";

/** The selected player's team, matchup, season line, and stored boost. */
export function StudioPlayerHero({ league, research, date }: { league: string; research: PlayerResearch; date?: string }) {
  const { player, team, opponent, game, isHome, gameLog, teammateOut, upcoming } = research;
  const side = isHome ? game.home : game.away;
  const means = seasonMeans(gameLog);
  const volume = buildStatStrip(gameLog, gameLog);
  const usg = volume.find((stat) => stat.key === "usg")?.value ?? null;
  const fga = volume.find((stat) => stat.key === "fga")?.value ?? null;
  const boost = teammateOut?.impactNote && noteNamesPlayer(teammateOut.impactNote, player.name) ? teammateOut.impactNote : null;
  const defenseRank = upcoming.oppRanks.dvp;
  const defense = Number.isFinite(defenseRank) ? `${opponent.abbr} #${defenseRank} Def vs ${player.matchupPosition}` : null;
  return (
    <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#131720] p-4">
      <div className="flex items-start gap-4">
        <span className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-7 w-[3px] shrink-0 rounded-full" style={{ background: team.color }} />
          <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-14!" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className={cn(studioDisplay, "truncate text-[22px] leading-none font-bold text-white uppercase")}>{player.name}</h2>
          <p className="mt-1 text-[12px] text-zinc-400">
            {player.position} · {team.fullName} ({formatRecord(side.record)}) · {isHome ? "vs" : "@"} {opponent.fullName} · {formatTipTime(game.startsAt)}
            {game.network ? ` · ${game.network}` : ""}
          </p>
          {boost ? <p className="mt-2 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">{boost}</p> : null}
        </div>
        <div className="flex w-[min(22rem,46%)] shrink-0 flex-col items-end gap-2">
          {means || usg !== null || fga !== null || defense ? (
            <p className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-[13px] text-warm tabular-nums">
              {means ? (
                <>
                  <span>{formatAverage(means.pts)} PTS</span>
                  <span>{formatAverage(means.reb)} REB</span>
                  <span>{formatAverage(means.ast)} AST</span>
                  <span>{formatAverage(means.min)} MIN</span>
                </>
              ) : null}
              {usg !== null ? <span>{formatAverage(usg)}% USG</span> : null}
              {fga !== null ? <span>{formatAverage(fga)} FGA</span> : null}
              {defense ? <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-zinc-300">{defense}</span> : null}
            </p>
          ) : null}
          <Link href={routes.studioMatchup(league, game.id, date)} className="rounded-lg bg-white/5 px-3 py-2 text-[11px] tracking-wide text-amber-200 hover:bg-white/10">
            Matchup Studio →
          </Link>
        </div>
      </div>
    </section>
  );
}
