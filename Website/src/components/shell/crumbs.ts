import type { NavIndex, SlateDate } from "@/data/types";
import { formatGameCount, formatSlateDate, formatTipTime } from "@/lib/format";
import { GAME_SECTIONS, routes, type GameSection } from "@/lib/routes";
import { defaultSlateDate } from "@/lib/slateDate";

export interface CrumbOption {
  value: string;
  label: string;
  detail?: string;
  href: string;
}

/**
 * One step of the top bar's breadcrumb. A step with more than one place to go
 * is a menu; a step back up is a link; the page itself is text.
 */
export type Crumb =
  | { kind: "text"; label: string; mono?: boolean }
  | { kind: "link"; label: string; href: string; mono?: boolean }
  | { kind: "menu"; label: string; menuLabel: string; value: string; options: CrumbOption[]; mono?: boolean };

export interface CrumbInput {
  pathname: string;
  /** The Games board's `?date`, if any. */
  dateParam: string | null;
  league: string;
  leagueName: string;
  nav: NavIndex;
  /** Where a link to a game goes: the tab the reader last left it on. */
  gameHref: (gameId: string) => string;
}

/** Date › game › player, as far as the page goes. */
export function crumbsFor({ pathname, dateParam, league, leagueName, nav, gameHref }: CrumbInput): Crumb[] {
  const [, , section, detail, sub] = pathname.split("/");
  const today = defaultSlateDate(nav.dates);

  if (section === "games" && detail) {
    const game = nav.games.find((item) => item.id === detail);
    if (!game) return [dateCrumb(league, nav.dates, today, today, false)];
    const tab = GAME_SECTIONS.includes(sub as GameSection) ? (sub as GameSection) : GAME_SECTIONS[0];
    const night = nav.games.filter((item) => item.date === game.date).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return [
      dateCrumb(league, nav.dates, game.date, today, false),
      choice(
        "Choose a game",
        game.id,
        game.label,
        night.map((item) => ({ value: item.id, label: item.label, detail: formatTipTime(item.startsAt), href: routes.game(league, item.id, tab) })),
        true,
      ),
    ];
  }

  if (section === "players" && detail) {
    const player = nav.players.find((item) => item.id === detail);
    const game = nav.games.find((item) => item.id === player?.gameId);
    if (!player || !game) return [dateCrumb(league, nav.dates, today, today, false)];
    const rosters = nav.players.filter((item) => item.gameId === game.id);
    return [
      dateCrumb(league, nav.dates, game.date, today, false),
      { kind: "link", label: game.label, href: gameHref(game.id), mono: true },
      choice(
        "Choose a player",
        player.id,
        player.name,
        rosters.map((item) => ({ value: item.id, label: item.name, detail: item.teamAbbr, href: routes.player(league, item.id) })),
      ),
    ];
  }

  if (section === "players") return [dateCrumb(league, nav.dates, nav.slateDate, today, false), { kind: "text", label: "Player props" }];
  if (section === "leaders") return [{ kind: "text", label: "Leaders" }];

  // The Games board: its date is the page's own choice.
  const date = nav.dates.some((entry) => entry.date === dateParam) ? dateParam! : today;
  const count = nav.dates.find((entry) => entry.date === date)?.gameCount ?? 0;
  return [dateCrumb(league, nav.dates, date, today, true), { kind: "text", label: `${count} ${leagueName} ${count === 1 ? "matchup" : "matchups"}` }];
}

/** The night, opening the Games board on it. On the board itself it is the page, so it only becomes a menu. */
function dateCrumb(league: string, dates: readonly SlateDate[], date: string, today: string, onBoard: boolean): Crumb {
  const entry = dates.find((item) => item.date === date);
  const label = entry ? formatSlateDate(entry) : "Games";
  const href = (value: string) => (value === today ? routes.games(league) : routes.games(league, value));
  if (dates.length > 1) {
    return choice(
      "Choose a date",
      date,
      label,
      dates.map((item) => ({ value: item.date, label: formatSlateDate(item), detail: formatGameCount(item), href: href(item.date) })),
    );
  }
  return onBoard ? { kind: "text", label } : { kind: "link", label, href: href(date) };
}

/** A menu when there is somewhere else to go, otherwise just the current choice. */
function choice(menuLabel: string, value: string, label: string, options: CrumbOption[], mono = false): Crumb {
  return options.length > 1 ? { kind: "menu", label, menuLabel, value, options, mono } : { kind: "text", label, mono };
}
