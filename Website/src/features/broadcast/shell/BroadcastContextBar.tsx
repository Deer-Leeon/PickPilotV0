"use client";

import { ContextBar, type GameCrumb } from "@/components/shell/ContextBar";
import type { SlateDate } from "@/data/types";
import { BroadcastDateTabs } from "./BroadcastDateTabs";
import { BroadcastPanelButton } from "./BroadcastPanelButton";

interface BroadcastContextBarProps {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  game?: GameCrumb;
  /** The player in front, as the last crumb. */
  player?: string | null;
}

/** Broadcast's context bar: the date tabs, then the game and player. The Stand Outs button sits beside the crumbs on phones. */
export function BroadcastContextBar({ dates, selectedDate, onSelectDate, game, player }: BroadcastContextBarProps) {
  return (
    <ContextBar
      resetKey={player ?? game?.selectedId ?? game?.shownId ?? selectedDate}
      date={
        <span className="flex shrink-0 items-center gap-3 px-2.5 pt-1.5">
          <BroadcastDateTabs dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} />
        </span>
      }
      game={game}
      player={player}
      trailing={
        <BroadcastPanelButton view="standOuts" className="md:hidden">
          Stand Outs
        </BroadcastPanelButton>
      }
    />
  );
}
