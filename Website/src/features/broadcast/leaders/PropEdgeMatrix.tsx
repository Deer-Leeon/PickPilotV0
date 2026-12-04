"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollFades } from "@/components/ui/useScrollFades";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { formatPercent } from "@/lib/format";
import { formatOdds } from "@/lib/research/odds";
import { isTopGrade } from "@/lib/research/grades";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { cn } from "@/lib/cn";
import { propLeg } from "@/features/slip/legs";
import { useSlip } from "@/features/slip/useSlip";
import type { EdgeProp } from "@/lib/research/broadcast/propQueue";
import { compareEdgeRows, type EdgeSortKey } from "@/lib/research/broadcast/edgeScore";
import { propLogBars } from "@/lib/research/broadcast/propLog";

type SortKey = EdgeSortKey | "matchup" | "l10" | "book" | "slip";
type Chip = "all" | "grade" | "hit" | "slip";

const DESK_DOWN: Record<SortKey, boolean> = {
  player: false,
  matchup: false,
  line: false,
  grade: true,
  l10: true,
  rate: true,
  book: false,
  slip: false,
};

/** The same filtered props as the plot, one row each. */
export function PropEdgeMatrix({
  league,
  rows,
  selectedId,
  onSelect,
  onOpen,
}: {
  league: string;
  rows: readonly EdgeProp[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const { legs } = useSlip();
  const [query, setQuery] = useState("");
  const [chip, setChip] = useState<Chip>("all");
  const [sort, setSort] = useState<{ key: SortKey; down: boolean }>({ key: "rate", down: true });
  const scroller = useRef<HTMLDivElement>(null);
  const { update, fades } = useScrollFades(scroller);
  const slateKey = rows.map((row) => row.player.id).join("\n");
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [query, chip, sort.key, sort.down, slateKey]);
  const saved = (row: EdgeProp) => {
    const prop = row.player.prop;
    if (!prop) return 0;
    const over = legs.some((leg) => leg.id === `prop:${row.player.id}:${prop.stat}:over:${prop.line}`);
    const under = legs.some((leg) => leg.id === `prop:${row.player.id}:${prop.stat}:under:${prop.line}`);
    return Number(over) + Number(under);
  };
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    if (needle && !row.player.name.toLowerCase().includes(needle)) return false;
    return passesChip(row, chip, saved(row));
  });
  const ordered = [...visible].sort((a, b) => orderRows(a, b, sort, saved));
  const choose = (key: SortKey) => setSort((current) => ({ key, down: current.key === key ? !current.down : DESK_DOWN[key] }));

  return (
    <div className="flex flex-col rounded-md bg-card @3xl:min-h-0 @3xl:flex-1 @3xl:overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          aria-label="Search props"
          className="min-w-32 flex-1 rounded-lg bg-inset px-2 py-1 text-label text-fg outline-none placeholder:text-fg-muted"
        />
        <div className="flex flex-wrap items-center gap-1">
          {([
            ["all", `All (${rows.length})`],
            ["grade", "Grade A"],
            ["hit", "70%+ Hit"],
            ["slip", "In Slip"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={chip === id}
              onClick={() => setChip(id)}
              className={cn("min-h-8 shrink-0 rounded-full px-2 py-1.5 text-caption sm:min-h-0 sm:py-0.5", chip === id ? "bg-accent-soft text-accent-fg" : "text-fg-muted hover:text-fg")}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="shrink-0 text-caption text-fg-muted">Showing {ordered.length} props</span>
      </div>
      <div ref={scroller} onScroll={update} className={cn("overflow-x-auto", fades, "@3xl:min-h-0 @3xl:flex-1 @3xl:overflow-auto")}>
      <table className="w-full border-separate border-spacing-0 text-left text-label">
        <thead className="sticky top-0 z-10 bg-card text-caption text-fg-muted">
          <tr>
            <Head label="Player" active={sort.key === "player"} down={sort.down} onClick={() => choose("player")} />
            <Head label="Matchup" onClick={() => choose("matchup")} />
            <Head label="Line" active={sort.key === "line"} down={sort.down} onClick={() => choose("line")} />
            <Head label="Grade" active={sort.key === "grade"} down={sort.down} onClick={() => choose("grade")} />
            <Head label="L10 bars" onClick={() => choose("l10")} />
            <Head label="Hit rate" active={sort.key === "rate"} down={sort.down} onClick={() => choose("rate")} />
            <Head label="Book" onClick={() => choose("book")} />
            <Head label="Slip" onClick={() => choose("slip")} />
          </tr>
        </thead>
        <tbody>
          {ordered.map((row) => {
            const prop = row.player.prop;
            const hits = row.player.hits;
            if (!prop || !hits || hits.total <= 0) return null;
            const ticks = propLogBars(row.player.log, prop.stat, prop.line, "l10");
            const selected = row.player.id === selectedId;
            const book = prop.overPrice !== 0 ? prop.overBook : prop.underBook;
            return (
              <tr id={`edge-row-${row.player.id}`} key={row.player.id} className={cn(selected && "bg-accent-soft")} onClick={() => onSelect(row.player.id)}>
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2">
                    <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border">
                      <PlayerAvatar name={row.player.name} headshotKey={row.player.headshotKey} className="size-full! border-0!" />
                    </span>
                    <span className="font-medium text-fg">{row.player.name} <span className="font-normal text-fg-muted">{row.player.position}</span></span>
                  </span>
                </td>
                <td className="px-3 py-2 text-fg-muted">{row.matchup}</td>
                <td className="px-3 py-2 text-fg">Over {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}</td>
                <td className="px-3 py-2 text-fg">{prop.grade}</td>
                <td className="px-3 py-2">
                  <span className="flex h-4 items-end gap-0.5">
                    {ticks.map((tick) => (
                      <span key={tick.id} className={cn("w-1 rounded-sm", tick.hit ? "h-full bg-good" : "h-1/2 bg-bad/80")} />
                    ))}
                  </span>
                </td>
                <td className="px-3 py-2 font-mono tabular-nums text-fg">{formatPercent(hits.hits / hits.total)} · {hits.hits}/{hits.total}</td>
                <td className="px-3 py-2 text-fg-muted">{book ?? ""}</td>
                <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                  <span className="flex items-center gap-1">
                    <MatrixSide league={league} player={row.player} side="over" />
                    <MatrixSide league={league} player={row.player} side="under" />
                    <button type="button" aria-label={`Research ${row.player.name}`} onClick={() => onOpen(row.player.id)} className="px-1 text-fg-muted hover:text-fg">↗</button>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function Head({ label, active = false, down = false, onClick }: { label: string; active?: boolean; down?: boolean; onClick: () => void }) {
  return (
    <th className="sticky top-0 z-10 bg-card px-3 py-2 font-normal">
      <button type="button" onClick={onClick} className="hover:text-fg">{label}{active ? (down ? " ↓" : " ↑") : ""}</button>
    </th>
  );
}

function MatrixSide({ league, player, side }: { league: string; player: EdgeProp["player"]; side: "over" | "under" }) {
  const { legs, toggle } = useSlip();
  const prop = player.prop;
  if (!prop) return null;
  const price = side === "over" ? prop.overPrice : prop.underPrice;
  if (price === 0) return null;
  const book = side === "over" ? prop.overBook : prop.underBook;
  const leg = propLeg({
    league,
    playerId: player.id,
    playerName: player.name,
    stat: prop.stat,
    line: prop.line,
    side,
    price,
    book,
    matchup: `${player.isHome ? "vs" : "@"} ${player.opponentAbbr}`,
    hits: player.hits?.hits,
    sample: player.hits?.total,
  });
  const saved = legs.some((item) => item.id === leg.id);
  return (
    <button type="button" aria-pressed={saved} onClick={() => toggle(leg)} className={cn("inline-flex min-w-[88px] items-center justify-center rounded-full px-2 py-1 font-mono text-caption font-semibold tabular-nums", saved ? "bg-selected text-selected-fg" : "bg-tint text-fg")}>
      {side === "over" ? "Over" : "Under"} {formatOdds(price)}{saved ? " ✓" : ""}
    </button>
  );
}

function passesChip(row: EdgeProp, chip: Chip, saved: number): boolean {
  if (chip === "all") return true;
  const prop = row.player.prop;
  const hits = row.player.hits;
  if (!prop || !hits || hits.total <= 0) return false;
  if (chip === "grade") return isTopGrade(prop.grade);
  if (chip === "hit") return hits.hits / hits.total >= 0.7;
  return saved > 0;
}

function orderRows(a: EdgeProp, b: EdgeProp, sort: { key: SortKey; down: boolean }, saved: (row: EdgeProp) => number): number {
  if (sort.key === "player" || sort.key === "line" || sort.key === "grade" || sort.key === "rate") {
    const left = sortRow(a);
    const right = sortRow(b);
    if (!left || !right) return 0;
    return compareEdgeRows(left, right, sort.key, sort.down);
  }
  const base = legacy(a, b, sort.key, saved);
  return sort.down ? -base : base;
}

function sortRow(row: EdgeProp) {
  const prop = row.player.prop;
  const hits = row.player.hits;
  if (!prop || !hits || hits.total <= 0) return null;
  return { name: row.player.name, line: prop.line, grade: prop.grade, rate: hits.hits / hits.total };
}

function legacy(a: EdgeProp, b: EdgeProp, key: SortKey, saved: (row: EdgeProp) => number): number {
  const propA = a.player.prop;
  const propB = b.player.prop;
  if (!propA || !propB) return 0;
  if (key === "matchup") return a.matchup.localeCompare(b.matchup);
  if (key === "book") return propA.overPrice - propB.overPrice;
  if (key === "l10") return hitCount(a) - hitCount(b);
  if (key === "slip") return saved(a) - saved(b);
  return 0;
}

function hitCount(row: EdgeProp): number {
  const prop = row.player.prop;
  if (!prop) return 0;
  return propLogBars(row.player.log, prop.stat, prop.line, "l10").filter((bar) => bar.hit).length;
}
