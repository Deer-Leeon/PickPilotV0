"use client";

import { useState } from "react";
import Link from "next/link";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamWash } from "@/components/media/TeamWash";
import type { Game, MatchupSample } from "@/data/types";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { MATCHUP_SAMPLES } from "@/lib/research/matchupSamples";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { DataAge } from "../shared/DataAge";
import { nested } from "../shared/styles";
import { SampleControl } from "../shared/SampleControl";
import { SampleViews } from "../shared/SampleViews";
import { MatchupSection } from "./MatchupSection";
import { SampleFigures } from "../shared/SampleFigures";
import type { StudioDuelist } from "./studioDuel";

const STEP = 3;

/** Both teams' rotation, highest points for the sample first. */
export function StudioMatchupPlayers({
  league,
  game,
  date,
  sample,
  seasonLabel,
  onSample,
  players,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: MatchupSample;
  seasonLabel: string;
  onSample: (sample: MatchupSample) => void;
  players: readonly StudioDuelist[];
}) {
  return (
    <div data-sample-root="players">
      <MatchupSection
        section="players"
        controls={<DataAge kind="props" subject="Props" games={[game]} />}
        filters={
          <div data-sample-controls="">
            <SampleControl label="Players sample" value={sample} onChange={onSample} seasonLabel={seasonLabel} scope="players" />
          </div>
        }
      >
        <SampleViews scope="players" samples={MATCHUP_SAMPLES} first={sample}>
          {(window) => <PlayerSample league={league} game={game} date={date} sample={window} players={players} />}
        </SampleViews>
      </MatchupSection>
    </div>
  );
}

function PlayerSample({
  league,
  game,
  date,
  sample,
  players,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: MatchupSample;
  players: readonly StudioDuelist[];
}) {
  const [shown, setShown] = useState(STEP);
  const points = (entry: StudioDuelist) => entry.player.samples[sample].averages?.pts ?? Number.NEGATIVE_INFINITY;
  const ranked = [...players].sort((a, b) => points(b) - points(a) || a.player.player.name.localeCompare(b.player.player.name));
  const visible = ranked.slice(0, shown);
  const remaining = ranked.length - visible.length;
  return (
    <div className={`${nested} p-5`}>
      {ranked.length === 0 ? (
        <p className="text-body text-fg-muted">No players in this sample.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((entry) => (
            <PlayerRow key={entry.player.player.id} league={league} game={game} date={date} sample={sample} entry={entry} />
          ))}
        </ul>
      )}
      {ranked.length > STEP ? (
        <div className="mt-3 flex justify-center gap-4">
          {shown > STEP ? (
            <button type="button" onClick={() => setShown(STEP)} className="rounded-md px-2 py-1 text-label font-medium text-fg-muted hover:text-fg max-sm:min-h-11 max-sm:px-3">
              Show less
            </button>
          ) : null}
          {remaining > 0 ? (
            <button type="button" onClick={() => setShown((count) => count + STEP)} className="rounded-md px-2 py-1 text-label font-medium text-fg-muted hover:text-fg max-sm:min-h-11 max-sm:px-3">
              Show {Math.min(STEP, remaining)} more
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function PlayerRow({
  league,
  game,
  date,
  sample,
  entry,
}: {
  league: string;
  game: Game;
  date?: string;
  sample: MatchupSample;
  entry: StudioDuelist;
}) {
  const { player } = entry.player;
  const line = entry.player.samples[sample];
  const home = player.teamId === game.home.team.id;
  const team = home ? game.home.team : game.away.team;
  const opponent = home ? game.away.team.abbr : game.home.team.abbr;
  const stamp = useStampStudio();
  const href = stamp(routes.studioPlayers(league, player.id, date));
  return (
    <li {...flashKey(standOutTargets.player(player.id))} className="relative z-0 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-card px-3 py-2.5">
      <TeamWash color={team.color} quiet />
      <Link href={href} className="group flex min-w-0 flex-1 items-center gap-3 max-sm:min-h-11">
        <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-10!" />
        <span className="min-w-0">
          <span className="block text-body font-semibold text-balance text-fg group-hover:text-accent-fg">{player.name}</span>
          <span className="block text-caption text-fg-muted">
            {player.position} · {team.abbr} vs {opponent}
          </span>
        </span>
      </Link>
      <SampleFigures line={line} layout="grid" />
    </li>
  );
}
