"use client";

import { useEffect, useRef, useState } from "react";
import { PlayerAvatar } from "@/components/media/PlayerAvatar";
import { GradeBadge } from "@/components/ui/Badge";
import { formatOdds } from "@/lib/research/odds";
import { formatPercent, lastName } from "@/lib/format";
import { isTopGrade } from "@/lib/research/grades";
import { STAT_FAMILIES } from "@/lib/research/stats";
import { cn } from "@/lib/cn";
import type { Grade } from "@/data/types";
import { layoutEdgeNodes } from "@/lib/research/broadcast/edgeLayout";
import { edgeGap, edgeGapDomain, edgeGapX, edgeHitY, edgeJitter, edgeScore, formatEdgeGap } from "@/lib/research/broadcast/edgeScore";
import { propLogBars, sliceAverage } from "@/lib/research/broadcast/propLog";
import type { EdgeProp } from "@/lib/research/broadcast/propQueue";

const Y_TICKS = [0.9, 0.75, 0.65, 0.55, 0.45];

const DOT = {
  a: "bg-good shadow-glow-home",
  b: "bg-selected shadow-glow-away",
  low: "bg-fg-faint",
} as const;

const RING = {
  a: "ring-good",
  b: "ring-selected",
  low: "ring-fg-muted",
} as const;

/** Hit rate against the log's distance from the line. */
export function PropEdgeRadar({ rows, selectedId, onSelect }: { rows: readonly EdgeProp[]; selectedId: string | null; onSelect: (id: string) => void }) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotSize, setPlotSize] = useState({ width: 1000, height: 280 });
  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || box.width === 0 || box.height === 0) return;
      const width = Math.round(box.width);
      const height = Math.round(box.height);
      setPlotSize((current) => (current.width === width && current.height === height ? current : { width, height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { nodes, domain, pills } = plotRows(rows, selectedId, plotSize);
  const hover = nodes.find((node) => node.id === hoverId) ?? null;
  const zeroX = edgeGapX(0, domain);
  const lineY = edgeHitY(0.65);

  return (
    <div className="relative min-h-64 rounded-md bg-card @3xl:flex-1">
      <div className="absolute inset-3">
        <div className="absolute top-2 bottom-8 left-0 w-9">
          {Y_TICKS.map((rate) => (
            <span key={rate} className="absolute -translate-y-1/2 font-mono text-caption text-fg-muted" style={{ top: `${edgeHitY(rate)}%` }}>
              {formatPercent(rate)}
            </span>
          ))}
        </div>
        <div ref={plotRef} className="absolute inset-x-10 top-2 bottom-8">
          <span className="pointer-events-none absolute inset-y-0 border-l border-dashed border-border-strong" style={{ left: `${zeroX}%` }} />
          <span className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border-strong" style={{ top: `${lineY}%` }} />
          {zeroX < 78 && lineY > 16 ? (
            <span className="pointer-events-none absolute font-mono text-caption text-fg-faint" style={{ left: `${zeroX + 2}%`, top: "4%" }}>
              HIGH EDGE ZONE
            </span>
          ) : null}
          <span className="pointer-events-none absolute top-1 left-1 z-10 flex flex-col gap-0.5 text-caption text-fg-muted">
            <LegendDot className="bg-good" label="Grade A" />
            <LegendDot className="bg-selected" label="Grade B+/B" />
            <LegendDot className="bg-fg-faint" label="Grade C/D" />
          </span>
          {nodes.map((node) => {
            const selected = node.id === selectedId;
            const hot = node.id === hoverId;
            const dot = node.face ? (
              <PlayerAvatar name={node.row.player.name} headshotKey={node.row.player.headshotKey} className={cn("size-[30px]! ring-2", selected ? "ring-selected" : RING[node.tone])} />
            ) : (
              <span className={cn("block size-2 rounded-full", DOT[node.tone])} />
            );
            // On a narrow plot the dots sit on each other, so the table below is how a prop is chosen.
            if (plotSize.width < 520) {
              return (
                <span key={node.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${node.x}%`, top: `${node.y}%` }}>
                  {dot}
                </span>
              );
            }
            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={selected}
                aria-label={node.row.player.name}
                onMouseEnter={() => setHoverId(node.id)}
                onMouseLeave={() => setHoverId(null)}
                onClick={() => onSelect(node.id)}
                className={cn("absolute -translate-x-1/2 -translate-y-1/2 transition", hot && "z-30 scale-125")}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                {dot}
              </button>
            );
          })}
          {pills.map((pill) => {
            const node = nodes.find((item) => item.id === pill.id);
            if (!node) return null;
            return (
              <span
                key={pill.id}
                className="pointer-events-none absolute flex h-5 w-24 items-center overflow-hidden rounded bg-inset/90 px-1.5 py-0.5 text-caption whitespace-nowrap text-fg shadow-sm"
                style={{ left: pill.left, top: pill.top }}
              >
                {node.label}
              </span>
            );
          })}
          {hover ? <Tip node={hover} /> : null}
          <span className="absolute -translate-x-1/2 font-mono text-caption text-fg-muted" style={{ left: `${zeroX}%`, top: "calc(100% + 6px)" }}>0.0</span>
          <GapLabel gap={domain.min} domain={domain} zeroX={zeroX} />
          <GapLabel gap={domain.max} domain={domain} zeroX={zeroX} />
        </div>
      </div>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={cn("size-1.5 rounded-full", className)} />
      {label}
    </span>
  );
}

function GapLabel({ gap, domain, zeroX }: { gap: number; domain: { min: number; max: number }; zeroX: number }) {
  const x = edgeGapX(gap, domain);
  if (Math.abs(x - zeroX) < 8) return null;
  return (
    <span className="absolute -translate-x-1/2 font-mono text-caption text-fg-muted" style={{ left: `${x}%`, top: "calc(100% + 6px)" }}>
      {formatEdgeGap(gap)}
    </span>
  );
}

function plotRows(rows: readonly EdgeProp[], selectedId: string | null, size: { width: number; height: number }) {
  const seeded = rows.flatMap((row) => {
    const prop = row.player.prop;
    const hits = row.player.hits;
    if (!prop || !hits || hits.total <= 0) return [];
    const average = sliceAverage(propLogBars(row.player.log, prop.stat, prop.line, "season").map((bar) => bar.total));
    const gap = edgeGap(average, prop.line);
    const score = edgeScore(prop.grade, hits.hits, hits.total, average, prop.line);
    if (gap === null || score === null) return [];
    return [{
      id: row.player.id,
      row,
      score,
      gap,
      tone: gradeTone(prop.grade),
      label: `${lastName(row.player.name)} · ${formatPercent(hits.hits / hits.total)}`,
      rate: hits.hits / hits.total,
      x: 0,
      y: 0,
      face: false,
    }];
  });
  const domain = edgeGapDomain(seeded.map((node) => node.gap));
  const placed = seeded.map((node) => {
    const jitter = edgeJitter(node.id);
    return {
      ...node,
      x: clampPlot(edgeGapX(node.gap, domain) + jitter.x),
      y: clampPlot(edgeHitY(node.rate) + jitter.y),
    };
  });
  const ranked = [...placed].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const faceIds = new Set(ranked.slice(0, 5).map((node) => node.id));
  if (selectedId) faceIds.add(selectedId);
  const seen = new Set<string>();
  const labelIds = [...ranked.slice(0, 5), ...placed.filter((node) => node.id === selectedId)].flatMap((node) => {
    if (seen.has(node.id)) return [];
    seen.add(node.id);
    return [node.id];
  });
  const layout = layoutEdgeNodes(placed.map((node) => ({ id: node.id, x: node.x, y: node.y, face: faceIds.has(node.id) })), size, labelIds);
  const moved = new Map(layout.nodes.map((node) => [node.id, node]));
  return {
    domain,
    pills: layout.pills,
    nodes: placed.map((node) => ({
      ...node,
      face: faceIds.has(node.id),
      x: moved.get(node.id)?.x ?? node.x,
      y: moved.get(node.id)?.y ?? node.y,
    })),
  };
}

function clampPlot(value: number) {
  return Math.min(96, Math.max(4, value));
}

function gradeTone(grade: Grade): keyof typeof DOT {
  if (isTopGrade(grade)) return "a";
  if (grade.startsWith("B")) return "b";
  return "low";
}

function Tip({ node }: { node: ReturnType<typeof plotRows>["nodes"][number] }) {
  const prop = node.row.player.prop;
  const hits = node.row.player.hits;
  if (!prop || !hits) return null;
  const ticks = propLogBars(node.row.player.log, prop.stat, prop.line, "l10");
  return (
    <div
      className="pointer-events-none absolute z-40 w-52 rounded-lg bg-inset/95 p-2.5 shadow-xl backdrop-blur-md"
      style={{ left: `${Math.min(node.x, 68)}%`, top: `${Math.max(node.y - 8, 0)}%` }}
    >
      <span className="flex items-center gap-2">
        <PlayerAvatar name={node.row.player.name} headshotKey={node.row.player.headshotKey} className="size-8" />
        <span>
          <span className="block text-label font-medium text-fg">{node.row.player.name} · {node.row.player.teamAbbr} · {node.row.player.position}</span>
          <span className="block text-caption text-fg-muted">{node.row.matchup}</span>
        </span>
      </span>
      <span className="mt-1.5 flex items-center gap-1.5 font-mono text-caption text-fg">
        O {prop.line} {STAT_FAMILIES[prop.stat].shortLabel}
        {prop.overPrice !== 0 ? ` (${formatOdds(prop.overPrice)} ${prop.overBook})` : ""}
        <GradeBadge grade={prop.grade} />
      </span>
      <span className="mt-1 block text-caption text-fg">Hit rate: {hits.hits}/{hits.total} ({formatPercent(hits.hits / hits.total)})</span>
      <span className="mt-1.5 flex h-4 items-end gap-0.5">
        {ticks.map((tick) => (
          <span key={tick.id} className={cn("w-1.5 flex-1 rounded-sm", tick.hit ? "h-full bg-good" : "h-1/2 bg-bad/80")} />
        ))}
      </span>
    </div>
  );
}
