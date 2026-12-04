import { TeamLogo } from "@/components/media/TeamLogo";
import { RememberedMatchupLink } from "@/components/research/RememberedMatchupLink";
import { ClockIcon } from "@/components/shell/icons";
import { Badge } from "@/components/ui/Badge";
import type { Game, GameInjuries, GameTeam, InjuryReportEntry, MarketSide } from "@/data/types";
import { boardLeg, type BoardMarket, type BoardSide } from "@/features/slip/legs";
import { formatRecord, formatTipTime, shortName } from "@/lib/format";
import { outSummary } from "@/lib/research/availability";
import { formatOdds, formatSpread } from "@/lib/research/odds";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { MarketCell } from "./MarketCell";

interface GameCardProps {
  league: string;
  game: Game;
  /** Tonight's injury report for both teams. Missing when the feed has none for this game. */
  injuries?: GameInjuries;
}

/**
 * The grid of one team's row, shared with the board's column headings so they
 * line up. Below the list's `@lg` width the team sits above its three prices.
 */
export const TEAM_ROW = "grid gap-2 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @lg:items-center @xl:grid-cols-2";
export const PRICE_COLUMNS = "grid grid-cols-3 gap-1.5 sm:gap-2";

/**
 * One game on the board. The top line says when it tips and leads into the
 * matchup; every price below it saves to the slip.
 */
export function GameCard({ league, game, injuries }: GameCardProps) {
  const { markets } = game;

  const cell = (market: BoardMarket, side: BoardSide, data: MarketSide, primary: string, secondary: string) => {
    const leg = boardLeg(league, game, market, side);
    return leg ? <MarketCell primary={primary} secondary={secondary} side={data} leg={leg} /> : null;
  };

  const teamRow = (side: "away" | "home") => {
    const spread = markets.spread[side];
    const moneyline = markets.moneyline[side];
    const totalSide = side === "away" ? "over" : "under";
    const total = markets.total[totalSide];
    return (
      <div className={TEAM_ROW}>
        <TeamLine team={game[side]} injuries={injuries?.[side].entries ?? []} />
        <div className={PRICE_COLUMNS}>
          {cell("spread", side, spread, formatSpread(spread.line ?? 0), formatOdds(spread.price))}
          {cell("moneyline", side, moneyline, formatOdds(moneyline.price), "ML")}
          {cell("total", totalSide, total, `${totalSide === "over" ? "O" : "U"} ${total.line}`, formatOdds(total.price))}
        </div>
      </div>
    );
  };

  return (
    <article aria-label={`${game.away.team.fullName} at ${game.home.team.fullName}`} className="relative overflow-hidden rounded-2xl bg-card shadow-lg">
      {/* Ambient glow in the away team's colour */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-64 opacity-25"
        style={{ background: `radial-gradient(circle at 0% 50%, ${game.away.team.color}, transparent 75%)` }}
      />

      <div className="relative p-4 sm:px-5">
        {/* Two groups that wrap whole: the tip time with its network, then the way to the matchup. */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex items-center gap-2 font-mono text-caption text-fg-muted">
            <ClockIcon className="size-3.5 shrink-0 text-fg-subtle" />
            <span className="whitespace-nowrap">{formatTipTime(game.startsAt)}</span>
            <span className="rounded bg-tint px-1.5 py-0.5 text-caption whitespace-nowrap">{game.network}</span>
          </div>
          {/* Pulled into the padding so the words, not the pill's hover fill, line up with the prices. */}
          <span className="-my-1.5 -mr-3 ml-auto">
            <RememberedMatchupLink league={league} gameId={game.id} />
          </span>
        </div>
        {/* No dividers: the two teams read as one block. */}
        <div className="space-y-4 @lg:space-y-3">
          {teamRow("away")}
          {teamRow("home")}
        </div>
      </div>
    </article>
  );
}

/**
 * A team's name on a line to itself, with its record and anyone ruled out
 * under it. The second line never wraps (one name, then a count), so every
 * game card is the same height.
 */
function TeamLine({ team: { team, record }, injuries }: { team: GameTeam; injuries: readonly InjuryReportEntry[] }) {
  const out = outSummary(injuries);
  return (
    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3" {...flashKey(standOutTargets.team(team.id))}>
      <TeamLogo team={team} className="size-9" />
      <div className="min-w-0">
        <p className="wrap-break-word text-body font-semibold text-fg">
          <span className="@xl:hidden">{team.nickname}</span>
          <span className="hidden @xl:inline">{team.fullName}</span>
        </p>
        <p className="flex h-5 items-center gap-1.5 overflow-hidden whitespace-nowrap">
          <span className="font-mono text-caption text-fg-muted">{formatRecord(record)}</span>
          {out ? (
            <span className="inline-flex" {...flashKey(standOutTargets.injury(out.named.id))}>
              <Badge tone="bad">{shortName(out.named.playerName)} out</Badge>
            </span>
          ) : null}
          {out && out.more > 0 ? <Badge tone="bad">+{out.more} out</Badge> : null}
        </p>
      </div>
    </div>
  );
}
