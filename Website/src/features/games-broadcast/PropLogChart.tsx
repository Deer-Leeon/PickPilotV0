"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import type { PropLogBar } from "./propLog";

const PART_LABEL = { pts: "PTS", reb: "REB", ast: "AST", threes: "3PM" } as const;

const MAKE = ["bg-emerald-300", "bg-emerald-500", "bg-emerald-700"];
const MISS = ["bg-red-400/75", "bg-red-700/70", "bg-red-950/80"];

/** Vertical game bars against the posted line. A combo stacks its real parts. */
export function PropLogChart({ bars, line }: { bars: readonly PropLogBar[]; line: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const peak = Math.max(line, ...bars.map((bar) => bar.total), 0);
  const linePct = peak > 0 ? (line / peak) * 100 : 0;
  const ticks = peak > 0 ? [peak, peak * 0.66, peak * 0.33, 0] : [];
  const active = bars.find((bar) => bar.id === hover) ?? null;

  if (bars.length === 0 || peak === 0) return null;

  return (
    <div>
      <div className="relative h-[240px] pl-8 lg:h-[270px]">
        {ticks.map((tick) => (
          <div key={tick} className="absolute right-0 left-8 border-t border-white/10" style={{ bottom: `${(tick / peak) * 100}%` }}>
            <span className="absolute right-full -translate-y-1/2 pr-1 font-mono text-[10px] tabular-nums text-warm-muted">{trim(tick)}</span>
          </div>
        ))}
        <div className="pointer-events-none absolute right-0 left-8 z-10 border-t border-dashed border-white/70" style={{ bottom: `${linePct}%` }}>
          <span className="absolute top-0 left-0 -translate-y-1/2 rounded bg-[#0B0D10] px-1.5 py-0.5 font-mono text-[10px] text-white">LINE {trim(line)}</span>
        </div>
        <div className="absolute inset-0 left-8 flex items-end justify-center gap-2">
          {bars.map((bar) => (
            <button
              key={bar.id}
              type="button"
              className="flex h-full min-w-[18px] max-w-12 flex-1 flex-col justify-end"
              onMouseEnter={() => setHover(bar.id)}
              onMouseLeave={() => setHover(null)}
              aria-label={`${bar.matchup}, ${trim(bar.total)} versus ${trim(line)}`}
            >
              <span className="mb-1 text-center font-mono text-[11px] tabular-nums text-white">{trim(bar.total)}</span>
              <div className="flex w-full flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(bar.total / peak) * 100}%` }}>
                {bar.parts.map((part, index) => (
                  <div
                    key={part.key}
                    className={cn("w-full", (bar.hit ? MAKE : MISS)[index] ?? (bar.hit ? MAKE[0] : MISS[0]))}
                    style={{ height: bar.total > 0 ? `${(part.value / bar.total) * 100}%` : 0 }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
        {active ? <Tip bar={active} line={line} /> : null}
      </div>
      <div className="mt-1 flex justify-center gap-2 pl-8">
        {bars.map((bar) => (
          <span key={bar.id} className="min-w-[18px] max-w-12 flex-1 truncate text-center font-mono text-[9px] text-warm-muted">
            {bar.matchup}
          </span>
        ))}
      </div>
    </div>
  );
}

function Tip({ bar, line }: { bar: PropLogBar; line: number }) {
  return (
    <div className="pointer-events-none absolute top-2 left-10 z-20 rounded border border-white/15 bg-[#0B0D10]/95 px-2 py-1.5 font-mono text-[11px] text-white">
      <p>{bar.matchup}</p>
      <p className="text-warm-muted">
        {trim(bar.total)} vs {trim(line)} · {bar.hit ? "OVER" : "MISS"}
      </p>
      {bar.parts.length > 1 ? (
        <p className="text-warm">{bar.parts.map((part) => `${trim(part.value)} ${PART_LABEL[part.key]}`).join(" · ")}</p>
      ) : null}
    </div>
  );
}

function trim(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
