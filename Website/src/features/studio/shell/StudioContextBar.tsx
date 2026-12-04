"use client";

import { ContextBar, type GameCrumb } from "@/components/shell/ContextBar";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { SlateDate } from "@/data/types";
import { formatGameCount, formatSlateDate } from "@/lib/format";
import { StudioPanelButton } from "./StudioPanelButtons";

interface StudioContextBarProps {
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  game?: GameCrumb;
  /** The player in front, as the last crumb. */
  player?: string | null;
  /** Show the player crumb only from this width up, where the page does not name the player itself. */
  playerFrom?: "lg";
}

/** Studio's context bar: the date is a menu, and the Stand Outs button sits beside the crumbs on phones. */
export function StudioContextBar({ dates, selectedDate, onSelectDate, game, player, playerFrom }: StudioContextBarProps) {
  const date = dates.find((entry) => entry.date === selectedDate);
  return (
    <ContextBar
      resetKey={player ?? game?.selectedId ?? game?.shownId ?? selectedDate}
      date={
        <ChoiceMenu
          label="Choose a date"
          value={selectedDate}
          onSelect={onSelectDate}
          options={dates.map((entry) => ({ value: entry.date, label: formatSlateDate(entry), detail: formatGameCount(entry) }))}
          className="text-body font-semibold text-fg"
        >
          {date ? formatSlateDate(date) : "Slate"}
        </ChoiceMenu>
      }
      game={game}
      player={player}
      playerFrom={playerFrom}
      trailing={
        <StudioPanelButton view="standOuts" className="md:hidden">
          Stand Outs
        </StudioPanelButton>
      }
    />
  );
}
