"use client";

import { ButtonTabs } from "@/components/ui/Tabs";
import { Term } from "@/components/ui/Term";
import type { Game, LeaderRow, League, SlateDate } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { explain } from "@/lib/glossary";
import type { BroadcastPropGame } from "@/lib/research/broadcast/broadcastProps";
import { standOutTargets } from "@/lib/research/standOuts/targets";
import type { BroadcastLeadersView } from "@/lib/routes";
import { BroadcastContextBar } from "../shell/BroadcastContextBar";
import { useBroadcastMatchupHref } from "../useBroadcastMatchupHref";
import { LeadersBoard } from "./LeadersBoard";
import { LeadersChart } from "./LeadersChart";
import { useBroadcastLeadersParams } from "./leadersParams";

const VIEW_TABS: readonly { value: BroadcastLeadersView; label: string }[] = [
  { value: "table", label: "Table" },
  { value: "chart", label: "Chart" },
];

/**
 * Leaders for one slate date: the ranked table, or the chart that
 * plots every featured prop. The classic leaders page is a different screen.
 */
export function BroadcastLeadersScreen({
  league,
  dates,
  date,
  today,
  night,
  games,
  rows,
  edgeGames,
}: {
  league: League;
  dates: readonly SlateDate[];
  date: string;
  today: string;
  /** The date's games, for the context bar. */
  night: readonly Game[];
  games: readonly { id: string; label: string }[];
  rows: readonly LeaderRow[];
  /** The slate's props with each player's log. Loaded only for the chart. */
  edgeGames: readonly BroadcastPropGame[] | null;
}) {
  const matchupHref = useBroadcastMatchupHref(league.id);
  const { params, setParams } = useBroadcastLeadersParams();
  const view: BroadcastLeadersView = params.view ?? "table";
  const gameId = params.game && games.some((game) => game.id === params.game) ? params.game : null;
  const dated = date === today ? undefined : date;
  useLocateStandOut((targets, event) => {
    if (view !== "chart" || !targets[0]?.startsWith(standOutTargets.leader(""))) return;
    event.preventDefault();
    void setParams({ view: null });
  });
  const selectDate = (next: string) => {
    void setParams({ date: next === today ? null : next, game: null });
  };

  return (
    <>
      <BroadcastContextBar
        dates={dates}
        selectedDate={date}
        onSelectDate={selectDate}
        game={{
          night,
          selectedId: gameId,
          allGames: true,
          onSelect: (id) => void setParams({ game: id ? id : null }),
          lead: gameId ? { label: "Research matchup", href: matchupHref(gameId, dated) } : undefined,
        }}
      />
      <div className="flex flex-col gap-3 bg-inset p-3 @3xl:min-h-0 @3xl:flex-1">
        <div className="shrink-0">
          <h1 className="text-title font-semibold text-fg">Leaders</h1>
          <p className="text-label text-fg-muted">
            Ranked by <Term {...explain("HIT_RATE")}>hit rate</Term> over the <Term {...explain("SAMPLE")} after=",">sample</Term> then by the games behind it
          </p>
        </div>
        <ButtonTabs label="Leaders view" tabs={VIEW_TABS} value={view} onChange={(next) => void setParams({ view: next === "chart" ? "chart" : null })} size="md" className="shrink-0" />
        {view === "chart" ? (
          <LeadersChart league={league.id} games={edgeGames ?? []} gameId={gameId} date={dated} />
        ) : (
          <LeadersBoard league={league.id} date={date} gameId={gameId} games={games} rows={rows} />
        )}
      </div>
    </>
  );
}
