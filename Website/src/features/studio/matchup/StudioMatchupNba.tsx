"use client";

import type { BenchSample, ComparisonWindow, Game, MatchupSample } from "@/data/types";
import type { MatchupForm } from "@/lib/research/studio/matchupForm";
import type { MockupLive } from "@/lib/research/studio/mockupLive";
import { SHARE_STATS, type ShareStat } from "@/lib/research/studio/scoringShare";
import type { ComparisonView } from "@/lib/research/studio/teamLines";
import type { MatchupParent, StudioMatchupSection } from "@/lib/routes";
import { StudioMatchupBench } from "./StudioMatchupBench";
import { StudioMatchupCourt } from "./StudioMatchupCourt";
import { StudioMatchupGame } from "./StudioMatchupGame";
import { StudioMatchupInjuries } from "./StudioMatchupInjuries";
import { StudioMatchupLineups } from "./StudioMatchupLineups";
import { StudioMatchupOdds } from "./StudioMatchupOdds";
import { StudioMatchupPlayers } from "./StudioMatchupPlayers";
import { StudioMatchupShare } from "./StudioMatchupShare";
import { StudioMatchupShortcuts } from "./StudioMatchupShortcuts";
import type { StudioMatchupBundle } from "./studioDuel";

/** NBA Matchup draws one parent: Pre-game research, or the Game card on Live or Post-game. */
export function StudioMatchupNba({
  league,
  game,
  bundle,
  form,
  live,
  parent,
  date,
  sample,
  players,
  share,
  dist,
  bench,
  teamWindow,
  compare,
  attack,
  seasonLabel,
  active,
  onJump,
  onSample,
  onPlayers,
  onShare,
  onDist,
  onBench,
  onTeamWindow,
  onCompare,
  onAttack,
}: {
  league: string;
  game: Game;
  bundle: StudioMatchupBundle;
  form: MatchupForm;
  live: MockupLive | null;
  parent: MatchupParent;
  date: string;
  sample: MatchupSample;
  players: MatchupSample;
  share: MatchupSample;
  dist: string;
  bench: BenchSample;
  teamWindow: ComparisonWindow;
  compare: ComparisonView;
  attack: "away" | "home";
  seasonLabel: string;
  active: StudioMatchupSection;
  onJump: (section: StudioMatchupSection) => void;
  onSample: (sample: MatchupSample) => void;
  onPlayers: (sample: MatchupSample) => void;
  onShare: (sample: MatchupSample) => void;
  onDist: (stat: ShareStat) => void;
  onBench: (sample: BenchSample) => void;
  onTeamWindow: (window: ComparisonWindow) => void;
  onCompare: (view: ComparisonView) => void;
  onAttack: (attack: "away" | "home") => void;
}) {
  if (parent !== "pre") return <StudioMatchupGame live={live} />;
  return (
    <div className="flex flex-col">
      <StudioMatchupShortcuts league={league} active={active} onSelect={onJump} />
      <StudioMatchupOdds league={league} game={game} bundle={bundle} {...form} />
      <StudioMatchupCourt league={league} game={game} bundle={bundle} date={date} />
      <StudioMatchupLineups
        league={league}
        game={game}
        bundle={bundle}
        date={date}
        sample={sample}
        seasonLabel={seasonLabel}
        onSample={onSample}
        teamWindow={teamWindow}
        onTeamWindow={onTeamWindow}
        compare={compare}
        onCompare={onCompare}
        attack={attack}
        onAttack={onAttack}
      />
      <StudioMatchupPlayers
        key={`${game.id}-${players}`}
        league={league}
        game={game}
        date={date}
        sample={players}
        seasonLabel={seasonLabel}
        onSample={onPlayers}
        players={[...bundle.awayStarters, ...bundle.homeStarters, ...bundle.awayBench, ...bundle.homeBench]}
      />
      <StudioMatchupShare
        gameAway={game.away}
        gameHome={game.home}
        away={[...bundle.awayStarters, ...bundle.awayBench]}
        home={[...bundle.homeStarters, ...bundle.homeBench]}
        sample={share}
        seasonLabel={seasonLabel}
        onSample={onShare}
        stat={(SHARE_STATS as readonly string[]).includes(dist) ? (dist as ShareStat) : "pts"}
        onStat={onDist}
      />
      <StudioMatchupBench game={game} bundle={bundle} sample={bench} seasonLabel={seasonLabel} onSample={onBench} />
      <StudioMatchupInjuries league={league} game={game} bundle={bundle} date={date} />
    </div>
  );
}
