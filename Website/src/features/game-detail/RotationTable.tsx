"use client";

import Link from "next/link";
import { BookBadge } from "@/components/media/BookBadge";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { TeamLogo } from "@/components/media/TeamLogo";
import { oddsPrice } from "@/components/research/PriceButton";
import { Badge, GradeBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SideScroller } from "@/components/ui/SideScroller";
import { Term } from "@/components/ui/Term";
import type { GameRoster, RotationPlayer, StatWindow } from "@/data/types";
import { propLeg } from "@/features/slip/legs";
import { SlipPriceButton } from "@/features/slip/SlipPriceButton";
import { cn } from "@/lib/cn";
import { formatAverage, shortName } from "@/lib/format";
import { explain } from "@/lib/glossary";
import { formatOdds } from "@/lib/research/odds";
import { formatPropLine } from "@/lib/research/stats";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import type { Rotation } from "@/lib/routes";
import { researchHref } from "./researchHref";

interface RotationTableProps {
  league: string;
  roster: GameRoster;
  /** "vs NYK" or "@ BOS", used on slip legs. */
  matchup: string;
  window: StatWindow;
  /** The bench is listed only in the full rotation. */
  rotation: Rotation;
}

/**
 * One team's rotation: averages for the chosen window, each player's featured
 * prop and its grade. On narrow screens the table scrolls sideways and the
 * player column stays in place. The prop line is the button that saves it.
 */
export function RotationTable({ league, roster, matchup, window, rotation }: RotationTableProps) {
  const out = roster.injuries.find((entry) => entry.status === "OUT");

  const row = (entry: RotationPlayer) => {
    const { player, featuredProp, featuredHits } = entry;
    const averages = entry.averages[window];
    const href = researchHref(league, entry);
    return (
      <tr key={player.id} className="group transition hover:bg-tint" {...flashKey(standOutTargets.player(player.id))}>
        <th scope="row" className="sticky left-0 z-10 bg-card py-2.5 pr-1 text-left sm:pr-3 font-normal transition group-hover:bg-raised">
          <Link href={href} className="flex items-center gap-2 sm:gap-2.5">
            <PlayerAvatar name={player.name} headshotKey={player.headshotKey} className="size-7" />
            <span className="whitespace-nowrap">
              <span className="font-semibold text-fg group-hover:underline">
                <span className="@lg:hidden">{shortName(player.name)}</span>
                <span className="hidden @lg:inline">{player.name}</span>
              </span>
              <span className="ml-1 font-mono text-caption text-fg-subtle">{player.position}</span>
            </span>
          </Link>
        </th>
        <td className="px-2 py-2.5 text-right font-mono text-fg-soft">{formatAverage(averages.pts)}</td>
        <td className="px-2 py-2.5 text-right font-mono text-fg-soft">{formatAverage(averages.reb)}</td>
        <td className="px-2 py-2.5 text-right font-mono text-fg-soft">{formatAverage(averages.ast)}</td>
        <td className="whitespace-nowrap px-2 py-1.5 text-right">
          {featuredProp ? (
            <SlipPriceButton
              leg={propLeg({
                league,
                playerId: player.id,
                playerName: player.name,
                stat: featuredProp.stat,
                line: featuredProp.line,
                side: "over",
                price: featuredProp.over.price,
                book: featuredProp.over.book,
                matchup,
                hits: featuredHits?.hits,
                sample: featuredHits?.total,
              })}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 font-mono"
            >
              <span className="font-medium">{formatPropLine(featuredProp.line, featuredProp.stat)}</span>
              <span className={cn("text-caption", oddsPrice)}>{formatOdds(featuredProp.over.price)}</span>
              <BookBadge book={featuredProp.over.book} />
            </SlipPriceButton>
          ) : (
            <span className="font-mono text-fg-faint">—</span>
          )}
        </td>
        <td className="py-2.5 pl-2 text-right">{featuredProp ? <GradeBadge grade={featuredProp.grade} /> : null}</td>
      </tr>
    );
  };

  return (
    <Card className="@container flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <TeamLogo team={roster.team} className="size-6 rounded-md p-0.5" />
          <h2 className="text-label font-bold text-fg">{roster.team.fullName}</h2>
        </div>
        {out ? (
          <Badge tone="bad">
            {shortName(out.playerName)} OUT
          </Badge>
        ) : null}
      </div>

      <SideScroller fadeStart={false} className="px-4 pb-3 pt-4 sm:px-5">
        <table className="w-full border-collapse text-left text-label">
          <thead>
            <tr className="text-caption text-fg-subtle">
              <th scope="col" className="sticky left-0 z-10 bg-card pb-2 font-normal">
                Player
              </th>
              <th scope="col" className="px-2 pb-2 text-right font-normal">
                PTS
              </th>
              <th scope="col" className="px-2 pb-2 text-right font-normal">
                REB
              </th>
              <th scope="col" className="px-2 pb-2 text-right font-normal">
                AST
              </th>
              <th scope="col" className="px-2 pb-2 text-right font-normal">
                Prop line
              </th>
              <th scope="col" className="pb-2 pl-2 text-right font-normal">
                <Term {...explain("GRADE")} />
              </th>
            </tr>
          </thead>
          <tbody>
            {roster.starters.map(row)}
            {rotation === "full" ? (
              <>
                <tr className="bg-raised">
                  <td colSpan={6} className="px-2 py-1.5 text-caption font-medium text-fg-subtle">
                    <span className="sticky left-2">Bench rotation</span>
                  </td>
                </tr>
                {roster.bench.map(row)}
              </>
            ) : null}
          </tbody>
        </table>
      </SideScroller>
    </Card>
  );
}
