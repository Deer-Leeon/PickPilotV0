import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatMonthDay, formatWeekdayDate } from "@/lib/format";
import {
  BATTERY_CELLS,
  formatRecentGames,
  formatRest,
  REST_WINDOW,
  restCharge,
  restEdgeSentence,
  restSentence,
  restTone,
  type MockupRestClub,
  type RestDay,
  type RestTone,
} from "@/lib/research/studio/teamRest";
import { RankedName } from "../RankedName";
import { fieldLabel } from "../styles";

const TONE_FILL: Record<RestTone, string> = {
  good: "bg-good",
  warn: "bg-warn-fg",
  bad: "bg-bad",
};

/** Two clubs' rest before the game, in the order given, then which club is fresher. A selected club is filled. */
export function RestPair({ clubs, selectedId }: { clubs: readonly [MockupRestClub, MockupRestClub]; selectedId: string | null }) {
  const edge = restEdgeSentence(clubs[0], clubs[1]);
  return (
    <div>
      <div className="flex flex-col gap-5">
        {clubs.map((club) => (
          <RestClub key={club.team.id} club={club} selected={club.team.id === selectedId} />
        ))}
      </div>
      {edge ? <p className="mt-5 text-body font-medium text-fg">{edge}</p> : null}
    </div>
  );
}

function RestClub({ club, selected }: { club: MockupRestClub; selected: boolean }) {
  const sentence = restSentence(club);
  return (
    <div>
      <div className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
        <TeamLogo team={club.team} className="size-7!" />
        <p className={cn("min-w-0 flex-1 wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <RankedName rank={club.rank} name={club.team.fullName} />
        </p>
        {club.restDays !== null ? (
          <p className="shrink-0 text-body font-semibold whitespace-nowrap">{formatRest(club.restDays)}</p>
        ) : null}
      </div>
      <div className="mt-3 flex items-center gap-3 px-2">
        {club.restDays !== null ? <Battery rest={club.restDays} /> : null}
        {sentence ? <p className="min-w-0 text-label text-fg-muted">{sentence}</p> : null}
      </div>
      {club.window.length > 0 ? <RecentStrip days={club.window} /> : null}
    </div>
  );
}

/** Lit segments are days off; the body and nub are shades, not an outline. Upright fills from the bottom. */
export function Battery({ rest, upright = false }: { rest: number; upright?: boolean }) {
  const charge = restCharge(rest) ?? 0;
  const fill = TONE_FILL[restTone(rest)];
  const cells = Array.from({ length: BATTERY_CELLS }, (_, index) => (
    <span key={index} className={cn(upright ? "h-3.5 w-5 rounded-sm" : "h-5 w-3 rounded-sm", index < charge ? fill : "bg-fg/15")} />
  ));
  return (
    <div
      role="img"
      aria-label={`${charge} of ${BATTERY_CELLS} charged`}
      className={cn("flex shrink-0", upright ? "flex-col items-center" : "items-center")}
    >
      {upright ? <span className="h-1 w-2.5 rounded-t-sm bg-fg/10" /> : null}
      <div className={cn("flex gap-0.5 rounded-md bg-fg/10 p-0.5", upright && "flex-col-reverse")}>{cells}</div>
      {upright ? null : <span className="h-2.5 w-1 rounded-r-sm bg-fg/10" />}
    </div>
  );
}

/** One club's rest, load, and last eight days. A filled day is a game. */
export function RestMeter({ club, named = true }: { club: MockupRestClub; /** False when the column already names the club. */ named?: boolean }) {
  const sentence = restSentence(club);
  return (
    <div className="min-w-0 rounded-lg bg-card px-3 py-3">
      <div className="flex items-center gap-2.5">
        {named ? (
          <>
            <TeamLogo team={club.team} className="size-7!" />
            <p className="min-w-0 flex-1 wrap-break-word text-name font-semibold text-fg">
              <RankedName rank={club.rank} name={club.team.nickname} />
            </p>
          </>
        ) : (
          <p className={fieldLabel}>Rest</p>
        )}
        {club.restDays !== null ? (
          <p className="ml-auto shrink-0 text-body font-semibold whitespace-nowrap text-fg">{formatRest(club.restDays)}</p>
        ) : null}
      </div>
      {club.restDays === null ? <p className="mt-2 text-body text-fg-muted">No earlier game this season</p> : null}
      {club.recent !== null ? (
        <p className="mt-1 text-label text-fg-muted">
          {formatRecentGames(club.recent)} in the last {REST_WINDOW} days
        </p>
      ) : null}
      {club.window.length > 0 ? (
        <div className="mt-3">
          <p className={fieldLabel}>Last {REST_WINDOW} days</p>
          <ol className="mt-1.5 grid grid-cols-8 gap-1">
            {club.window.map((day) => (
              <li key={day.date}>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-8 items-center justify-center rounded-md text-caption tabular-nums",
                    day.played ? "bg-active font-semibold text-fg" : "bg-raised text-fg-faint",
                  )}
                >
                  {formatMonthDay(day.date).day}
                </span>
                <span className="sr-only">
                  {formatWeekdayDate(day.date)}: {day.played ? "played" : "no game"}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {sentence ? <p className="sr-only">{sentence}</p> : null}
    </div>
  );
}

/** One cell per day before the game, oldest first, filled where the club played. */
function RecentStrip({ days }: { days: readonly RestDay[] }) {
  return (
    <div className="mt-3 px-2">
      <p className={fieldLabel}>Last {REST_WINDOW} days</p>
      <ol className="mt-1.5 grid grid-cols-8 gap-1">
        {days.map((day) => (
          <li key={day.date}>
            <span aria-hidden="true" className={cn("block h-2 rounded-full", day.played ? "bg-fg" : "bg-fg/15")} />
            <span aria-hidden="true" className="mt-1 block text-center text-caption tabular-nums text-fg-faint">
              {formatMonthDay(day.date).day}
            </span>
            <span className="sr-only">
              {formatWeekdayDate(day.date)}: {day.played ? "played" : "no game"}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
