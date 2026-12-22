import { TeamLogo } from "@/components/media/TeamLogo";
import { cn } from "@/lib/cn";
import { formatRecord, formatWeekdayDate } from "@/lib/format";
import type { MockupMarketPath, MockupOdds, MockupOddsSide } from "@/lib/research/studio/mockupOdds";
import { RankedName } from "../../shared/RankedName";
import { fieldLabel } from "../../shared/styles";

const MARKET_LABELS = ["Spread", "Moneyline", "Total"] as const;

/** Each club with its record before tip and its three latest prices, then the open-to-latest path under each market. */
export function OddsMock({ row }: { row: MockupOdds | undefined }) {
  if (!row?.gameDate) {
    return <p className="mt-5 text-body text-fg-muted">No saved game for this club.</p>;
  }
  if (!row.away || !row.home) {
    return <p className="mt-5 text-body text-fg-muted">No line was saved before tip.</p>;
  }
  return (
    <div className="@container mt-5">
      <div className="hidden @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_repeat(3,7.5rem)] @3xl:items-center @3xl:gap-x-3 @3xl:gap-y-3">
        <span />
        {MARKET_LABELS.map((label) => (
          <span key={label} className={cn(fieldLabel, "text-center")}>
            {label}
          </span>
        ))}
        <ClubPrices side={row.away} selected={row.side === "away"} layout="row" />
        <ClubPrices side={row.home} selected={row.side === "home"} layout="row" />
      </div>
      <div className="flex flex-col gap-4 @3xl:hidden">
        <ClubPrices side={row.away} selected={row.side === "away"} layout="stack" />
        <ClubPrices side={row.home} selected={row.side === "home"} layout="stack" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 @md:grid-cols-3">
        <MarketPath label="Spread" path={row.path?.spread ?? null} oneSave={row.oneSave} />
        <MarketPath label="Moneyline" path={row.path?.moneyline ?? null} oneSave={row.oneSave} />
        <MarketPath label="Total" path={row.path?.total ?? null} oneSave={row.oneSave} />
      </div>
      {row.matchup ? (
        <p className="mt-4 text-caption text-fg-faint">
          {row.matchup} · {formatWeekdayDate(row.gameDate)}
        </p>
      ) : null}
    </div>
  );
}

function ClubPrices({ side, selected, layout }: { side: MockupOddsSide; selected: boolean; layout: "row" | "stack" }) {
  const name = (
    <div className={cn("flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5", selected && "bg-selected text-selected-fg")}>
      <TeamLogo team={side.team} className="size-7!" />
      <div className="min-w-0">
        <p className={cn("wrap-break-word text-name font-semibold", selected ? "text-selected-fg" : "text-fg")}>
          <RankedName rank={side.rank} name={side.team.nickname} />
        </p>
        <p className={cn("mt-0.5 text-label tabular-nums", selected ? "text-selected-fg" : "text-fg-muted")}>{formatRecord(side.record)}</p>
      </div>
    </div>
  );
  const prices = (
    <>
      <PriceCell line={side.spread?.line ?? null} price={side.spread?.price ?? null} />
      <PriceCell line={null} price={side.moneyline?.price ?? null} />
      <PriceCell line={side.total?.line ?? null} price={side.total?.price ?? null} />
    </>
  );
  if (layout === "stack") {
    return (
      <div>
        {name}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <p className={cn(fieldLabel, "text-center")}>Spread</p>
          <p className={cn(fieldLabel, "text-center")}>Moneyline</p>
          <p className={cn(fieldLabel, "text-center")}>Total</p>
          {prices}
        </div>
      </div>
    );
  }
  return (
    <>
      {name}
      {prices}
    </>
  );
}

function PriceCell({ line, price }: { line: string | null; price: string | null }) {
  if (price === null) return <span />;
  return (
    <div className="flex min-h-11 flex-col items-center justify-center rounded-lg bg-raised px-1 py-1.5">
      {line ? (
        <span data-fit="line" className="text-body font-semibold tabular-nums whitespace-nowrap text-fg">
          {line}
        </span>
      ) : null}
      <span data-fit="price" className="text-body font-semibold tabular-nums whitespace-nowrap text-fg">
        {price}
      </span>
    </div>
  );
}

function MarketPath({ label, path, oneSave }: { label: string; path: MockupMarketPath | null; oneSave: boolean }) {
  return (
    <div className="rounded-lg bg-raised px-3 py-2">
      <p className={fieldLabel}>{label}</p>
      {path ? (
        path.unchanged ? (
          <p className="mt-1 text-body text-fg">Unchanged</p>
        ) : (
          <div className="mt-1 flex flex-col gap-0.5">
            <p className="text-body text-fg-muted">
              Open <span className="font-semibold tabular-nums whitespace-nowrap text-fg">{path.open}</span>
            </p>
            <p className="text-body text-fg-muted">
              Latest <span className="font-semibold tabular-nums whitespace-nowrap text-fg">{path.latest}</span>
            </p>
          </div>
        )
      ) : oneSave ? (
        <p className="mt-1 text-body text-fg-muted">Only one line was saved</p>
      ) : (
        <p className="mt-1 text-body text-fg-muted">No line was saved before tip.</p>
      )}
    </div>
  );
}
