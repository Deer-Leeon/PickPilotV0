"use client";

import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { Game, GameStatus, SlateDate } from "@/data/types";
import { formatMatchup, formatTipTime } from "@/lib/format";
import { tipWindow } from "@/lib/research/studio/tipWindow";
import { routes } from "@/lib/routes";
import { useStampStudio } from "../studioParams";
import { ReturnToTonight } from "../shell/ReturnToTonight";
import { StudioDateMenu } from "../shell/StudioDateMenu";
import { StudioPanelButton } from "../shell/StudioPanelButtons";
import { NeutralMark } from "../shared/NeutralMark";
import { StudioLiveMark } from "../shared/StudioLiveMark";
import { StudioMatchupPair } from "../shared/StudioMatchupPair";
import { NightStarButton } from "./NightStarButton";

/** The matchup's top row from 640px: the date, the teams in the middle, and the tip once. */
export function StudioMatchupTop({
  league,
  dates,
  selectedDate,
  onSelectDate,
  night,
  game,
  onSelectGame,
  hrefFor,
  date,
}: {
  league: string;
  dates: readonly SlateDate[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  night: readonly Game[];
  game: Game | undefined;
  onSelectGame: (gameId: string) => void;
  /** The address `onSelectGame` writes, so the game still opens when the handler is not attached. */
  hrefFor?: (gameId: string) => string;
  /** The matchup night, kept on player links so Players opens this game. */
  date?: string;
}) {
  const window = game?.status === "scheduled" ? tipWindow(game.startsAt) : null;
  const stamp = useStampStudio();
  return (
    <div className="grid grid-cols-1 items-center gap-y-2 px-3 pt-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-x-4 sm:px-5">
      <div className="@container min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StudioDateMenu dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} className="text-body font-semibold text-fg" />
          {game ? (
            <p className="flex flex-wrap items-center gap-x-2 text-body font-semibold whitespace-nowrap text-fg tabular-nums">
              <span>
                {formatTipTime(game.startsAt)}
                {game.status === "live" ? null : statusText(game.status)}
              </span>
              {game.status === "live" ? <StudioLiveMark /> : null}
              {window ? <span className="block text-caption font-medium text-fg-subtle @xs:inline @xs:text-body">{window}</span> : null}
            </p>
          ) : null}
          {game?.network ? <span className="rounded-full bg-tint px-2 py-0.5 text-caption font-semibold text-fg-muted">{game.network}</span> : null}
          {game?.neutral === true ? <NeutralMark /> : null}
        </div>
      </div>
      {game ? (
        <div className="flex justify-center justify-self-center">
          <ChoiceMenu
            label="Choose a game"
            value={game.id}
            onSelect={onSelectGame}
            lead={{ label: "Players in this game", href: stamp(routes.studioPlayers(league, undefined, date, game.id)) }}
            options={night.map((entry) => ({ value: entry.id, label: formatMatchup(entry), detail: formatTipTime(entry.startsAt), href: hrefFor?.(entry.id) }))}
          >
            <StudioMatchupPair game={game} score={false} />
          </ChoiceMenu>
        </div>
      ) : (
        <div className="hidden sm:block" aria-hidden="true" />
      )}
      <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:justify-self-end">
        <ReturnToTonight dates={dates} selectedDate={selectedDate} onSelectDate={onSelectDate} />
        <StudioPanelButton view="standOuts" className="md:hidden">
          Stand Outs
        </StudioPanelButton>
        {game ? <NightStarButton league={league} date={game.date} gameId={game.id} awayAbbr={game.away.team.abbr} homeAbbr={game.home.team.abbr} /> : null}
      </div>
    </div>
  );
}

/** The game crumb on a phone: the matchup over the tip and network, two lines in the 44px row. */
export function MatchupCrumbLabel({ game }: { game: Game }) {
  return (
    <span className="-my-1 flex flex-col items-start leading-tight">
      <span className="text-body font-semibold text-fg">{formatMatchup(game)}</span>
      <span className="flex flex-wrap items-center gap-x-1 text-caption text-fg-muted tabular-nums">
        <span>
          {formatTipTime(game.startsAt)}
          {game.status === "live" ? null : statusText(game.status)}
          {game.network ? ` · ${game.network}` : null}
          {game.neutral === true ? " · Neutral" : null}
        </span>
        {game.status === "live" ? <StudioLiveMark /> : null}
      </span>
    </span>
  );
}

function statusText(status: GameStatus): string {
  if (status === "final") return " · Final";
  if (status === "postponed") return " · Postponed";
  return "";
}

