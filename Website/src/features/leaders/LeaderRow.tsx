import Link from "next/link";
import { BookBadge } from "@/components/media/BookBadge";
import { GradeBadge } from "@/components/ui/Badge";
import type { LeaderRow } from "@/data/types";
import { leaderLeg } from "@/features/slip/legs";
import { SlipPriceButton } from "@/features/slip/SlipPriceButton";
import { cn } from "@/lib/cn";
import { leaderWindowRecord, type LeaderWindow } from "@/lib/research/leaders";
import { formatOdds } from "@/lib/research/odds";
import { leaderHref } from "@/lib/research/standOuts/leaders";
import { flashKey, standOutTargets } from "@/lib/research/standOuts/targets";
import { classicLinks } from "@/lib/routes";
import { HitRateBar, Identity, LastResults, recentResults } from "./leaderParts";

/**
 * Where each cell sits. Below @3xl a row stacks inside the board's three
 * columns: the name and grade, then the prop line and price, then the form
 * and rate. From @3xl every cell drops into its own column, in page order.
 */
const PLACE = {
  rank: "col-start-1 row-start-1",
  name: "col-start-2 row-start-1",
  grade: "col-start-3 row-start-1 justify-self-end @3xl:justify-self-center",
  prop: "col-start-2 row-start-2",
  price: "col-start-3 row-start-2 justify-self-end",
  form: "col-start-2 row-start-3",
  rate: "col-start-3 row-start-3",
} as const;

const RESET = "@3xl:col-start-auto @3xl:row-start-auto";

/** One row of the leaders board. The whole row opens the research behind it; the price, which saves the pick, sits above that link. */
export function LeaderTableRow({ league, rank, row, window }: { league: string; rank: number; row: LeaderRow; window: LeaderWindow }) {
  return (
    <li
      {...flashKey(standOutTargets.leader(row.id))}
      className="relative col-span-full grid grid-cols-subgrid items-center gap-y-2.5 rounded-xl px-3 py-3 transition hover:bg-tint @3xl:gap-y-0 @3xl:px-4"
    >
      <span className={cn("font-mono text-label text-fg-muted", PLACE.rank, RESET)}>#{rank}</span>
      <div className={cn("flex min-w-0 items-center gap-3", PLACE.name, RESET)}>
        <Identity row={row} size="size-8 shrink-0" />
        <div className="min-w-0">
          <Link href={leaderHref(row, classicLinks(league))} className="block wrap-break-word text-label font-bold text-fg after:absolute after:inset-0">
            {row.name}
          </Link>
          <div className="font-mono text-caption text-fg-muted">
            {row.team.abbr}
            <span className="@5xl:hidden"> · {row.matchupLabel}</span>
          </div>
        </div>
      </div>
      <span className="hidden whitespace-nowrap font-mono text-label text-fg-soft @5xl:block">{row.matchupLabel}</span>
      <span className={cn("min-w-0 font-mono text-label font-bold text-fg", PLACE.prop, RESET)}>{row.propLabel}</span>
      <span className={cn(PLACE.form, RESET)}>
        <LastResults results={recentResults(row, window)} />
      </span>
      <span className={cn("min-w-24", PLACE.rate, RESET)}>
        <HitRateBar record={leaderWindowRecord(row, window)} />
      </span>
      <span className={cn("flex", PLACE.price, RESET)}>
        <SlipPriceButton
          leg={leaderLeg(league, row)}
          className="relative z-10 inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-mono text-label font-semibold"
        >
          <span>{formatOdds(row.price)}</span>
          <BookBadge book={row.book} />
        </SlipPriceButton>
      </span>
      <span className={cn("flex", PLACE.grade, RESET)}>
        {row.grade ? <GradeBadge grade={row.grade} className="px-2 py-1 text-caption" /> : <span className="text-fg-faint">—</span>}
      </span>
    </li>
  );
}
