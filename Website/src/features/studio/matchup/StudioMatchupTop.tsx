"use client";

import { TeamLogo } from "@/components/media/TeamLogo";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { Game, GameTeam, SlateDate } from "@/data/types";
import { formatGameCount, formatMatchup, formatRecord, formatSlateDate, formatTipTime } from "@/lib/format";
import { tipWindow } from "@/lib/research/studio/tipWindow";
import { routes } from "@/lib/routes";
import { StudioPanelButton } from "../shell/StudioPanelButtons";

/** The matchup's top row from 640px: the date, the teams in the middle, and the tip once. */
export function StudioMatchupTop({
  league,
  dates,
  selectedDate,
  onSelectDate,
  night,
  game,
  onSelectGame,
  date,
}: {
  league: string;
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  night: readonly Game[];
  game: Game | undefined;
  onSelectGame: (gameId: string) => void;
  /** Left out of player links when the slate is tonight. */
  date?: string;
}) {
  const slate = dates.find((entry) => entry.date === selectedDate);
  const window = game ? tipWindow(game.startsAt) : null;
  return (
    <div className="grid grid-cols-1 items-center gap-y-2 px-3 pt-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-x-4 sm:px-5">
      <div className="@container min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ChoiceMenu
            label="Choose a date"
            value={selectedDate}
            onSelect={onSelectDate}
            options={dates.map((entry) => ({ value: entry.date, label: formatSlateDate(entry), detail: formatGameCount(entry) }))}
            className="text-body font-semibold text-fg"
          >
            {slate ? formatSlateDate(slate) : "Slate"}
          </ChoiceMenu>
          {game ? (
            <p className="text-body font-semibold whitespace-nowrap text-fg tabular-nums">
              {formatTipTime(game.startsAt)}
              {window ? <span className="block text-caption font-medium text-fg-subtle @xs:ml-2 @xs:inline @xs:text-body">{window}</span> : null}
            </p>
          ) : null}
          {game?.network ? <span className="rounded-full bg-tint px-2 py-0.5 text-caption font-semibold text-fg-muted">{game.network}</span> : null}
        </div>
      </div>
      {game ? (
        <div className="flex justify-center justify-self-center">
          <ChoiceMenu
            label="Choose a game"
            value={game.id}
            onSelect={onSelectGame}
            lead={{ label: "Players in this game", href: routes.studioPlayers(league, undefined, date, game.id) }}
            options={night.map((entry) => ({ value: entry.id, label: formatMatchup(entry), detail: formatTipTime(entry.startsAt) }))}
          >
            <span className="flex items-center gap-2">
              <TopTeam team={game.away} />
              <span aria-hidden="true" className="text-body font-medium text-fg-subtle">
                @
              </span>
              <TopTeam team={game.home} />
            </span>
          </ChoiceMenu>
        </div>
      ) : (
        <div className="hidden sm:block" aria-hidden="true" />
      )}
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:justify-self-end">
        <StudioPanelButton view="standOuts" className="md:hidden">
          Stand Outs
        </StudioPanelButton>
      </div>
    </div>
  );
}

/** The game crumb on a phone: the matchup over the tip and network, two lines in the 44px row. */
export function MatchupCrumbLabel({ game }: { game: Game }) {
  return (
    <span className="-my-1 flex flex-col items-start leading-tight">
      <span className="text-body font-semibold text-fg">{formatMatchup(game)}</span>
      <span className="text-caption text-fg-muted tabular-nums">
        {formatTipTime(game.startsAt)}
        {game.network ? ` · ${game.network}` : null}
      </span>
    </span>
  );
}

function TopTeam({ team }: { team: GameTeam }) {
  return (
    <span className="flex items-center gap-2">
      <TeamLogo team={team.team} className="size-7!" />
      <span className="font-display text-title font-bold tracking-tight text-fg uppercase">{team.team.abbr}</span>
      <span className="text-label text-fg-muted tabular-nums">{formatRecord(team.record)}</span>
    </span>
  );
}
