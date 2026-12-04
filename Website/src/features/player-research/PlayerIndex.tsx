import { PageColumn } from "@/components/shell/PageColumn";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Term } from "@/components/ui/Term";
import type { SlateGamePlayers } from "@/data/types";
import { explain } from "@/lib/glossary";
import { PlayerIndexGame } from "./PlayerIndexGame";

interface PlayerIndexProps {
  league: string;
  slate: readonly SlateGamePlayers[];
}

/** Every player on tonight's slate, grouped by game: the way into prop research. */
export function PlayerIndex({ league, slate }: PlayerIndexProps) {
  return (
    <PageColumn>
      <header>
        <h1 className="text-title font-bold tracking-tight text-fg">Player props</h1>
        <p className="mt-1 text-label text-fg-muted">
          Tonight&apos;s rotations with each player&apos;s featured line and its <Term {...explain("GRADE")} after=".">grade</Term> Pick a player to open
          their research.
        </p>
      </header>

      {slate.length === 0 ? (
        <Card>
          <EmptyState title="No games tonight" description="Player props appear here once the slate is posted." />
        </Card>
      ) : (
        slate.map(({ game, rosters }) => <PlayerIndexGame key={game.id} league={league} game={game} rosters={rosters} />)
      )}
    </PageColumn>
  );
}
