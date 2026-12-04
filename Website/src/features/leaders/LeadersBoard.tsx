"use client";

import { useQueryStates } from "nuqs";
import { PageColumn } from "@/components/shell/PageColumn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Term } from "@/components/ui/Term";
import type { LeaderRow } from "@/data/types";
import { explain } from "@/lib/glossary";
import {
  DEFAULT_LEADER_WINDOW,
  LEADER_FILTER_LABELS,
  LEADER_WINDOWS,
  rankLeaders,
  selectLeaders,
  type LeaderFilter,
  type LeaderWindow,
} from "@/lib/research/leaders";
import { sampleOptions } from "@/lib/research/sample";
import { CategoryFilter } from "./CategoryFilter";
import { leaderParsers } from "./leadersParams";
import { LeadersTable } from "./LeadersTable";

interface LeadersBoardProps {
  league: string;
  leagueName: string;
  gameCount: number;
  /** Every posted row for the slate. The board ranks them for the sample on screen. */
  rows: readonly LeaderRow[];
}

interface LeadersViewProps extends LeadersBoardProps {
  filter: LeaderFilter;
  window: LeaderWindow;
  onFilterChange: (filter: LeaderFilter) => void;
  onWindowChange: (window: LeaderWindow) => void;
}

const WINDOW_OPTIONS = sampleOptions(LEADER_WINDOWS);

function LeadersView({ league, leagueName, gameCount, rows, filter, window, onFilterChange, onWindowChange }: LeadersViewProps) {
  const leaders = selectLeaders(rankLeaders(rows, window), filter);

  return (
    <PageColumn>
      <div className="space-y-3">
        <div>
          <h1 className="text-title font-bold tracking-tight text-fg">Leaders</h1>
          <p className="mt-1 text-label text-fg-muted">
            Ranked by <Term {...explain("HIT_RATE")}>hit rate</Term> over the <Term {...explain("SAMPLE")} after=",">sample</Term> then by the games
            behind it. {leagueName} player props and team lines across tonight&apos;s {gameCount}-game slate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="text-caption font-medium text-fg-subtle">
              <Term {...explain("SAMPLE")}>Sample</Term>
            </span>
            <SegmentedControl label="Sample window" options={WINDOW_OPTIONS} value={window} onChange={onWindowChange} />
          </div>
          {/* On a phone the categories take a row of their own rather than a sliver beside the sample switch. */}
          <CategoryFilter value={filter} onChange={onFilterChange} className="min-w-0 basis-full sm:flex-none" />
        </div>
      </div>

      {leaders.length === 0 ? (
        <Card>
          <EmptyState
            title="Nothing to rank here yet"
            description={`No ${LEADER_FILTER_LABELS[filter].toLowerCase()} on tonight's slate have enough games behind them.`}
            action={
              filter === "ALL" ? undefined : (
                <Button size="sm" onClick={() => onFilterChange("ALL")}>
                  Show all props
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <LeadersTable league={league} leaders={leaders} window={window} />
      )}

      <p className="pb-4 text-caption leading-relaxed text-fg-subtle">
        Players need eight games and twenty minutes a night to qualify. Past results do not predict future outcomes.
      </p>
    </PageColumn>
  );
}

const noop = () => {};

/** What the server renders before the URL can be read: the default board. */
export function LeadersBoardFallback(props: LeadersBoardProps) {
  return <LeadersView {...props} filter="ALL" window={DEFAULT_LEADER_WINDOW} onFilterChange={noop} onWindowChange={noop} />;
}

/** The leaders board with its category and sample kept in the URL (?cat=REB&window=l5). */
export function LeadersBoard(props: LeadersBoardProps) {
  const [{ cat, window }, setParams] = useQueryStates(leaderParsers);
  return (
    <LeadersView
      {...props}
      filter={cat}
      window={window}
      onFilterChange={(next) => void setParams({ cat: next })}
      onWindowChange={(next) => void setParams({ window: next })}
    />
  );
}
