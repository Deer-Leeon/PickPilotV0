"use client";

import { Slider } from "radix-ui";
import { cn } from "@/lib/cn";
import {
  CHALLENGING_RANGE,
  FAVORABLE_RANGE,
  isRankChip,
  rangeOn,
  rangeScale,
  setChipRange,
  sliderEnds,
  snapBound,
  type ChipRange,
  type LogFilterChoice,
  type LogGame,
} from "@/lib/research/logFilters";
import type { RankWindow } from "@/lib/research/oppFilterRanks";
import { RankWindowSwitch } from "./RankWindowSwitch";

const FIELD = "w-16 rounded-md bg-control px-2 py-1 text-name text-fg max-sm:h-11";
const PRESET = "rounded-md bg-control px-2 py-1 text-caption font-medium text-fg-soft hover:bg-control-hover active:bg-control-hover max-sm:h-11";

function BoundField({
  id,
  side,
  label,
  value,
  scale,
  onBound,
}: {
  id: string;
  side: "lo" | "hi";
  label: string;
  value: number | null;
  scale: { lo: number; hi: number; step: number } | null;
  onBound: (next: number | null) => void;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step={scale?.step ?? 1}
      data-range-lo={side === "lo" ? id : undefined}
      data-range-hi={side === "hi" ? id : undefined}
      aria-label={label}
      value={value ?? ""}
      onChange={(event) => {
        if (event.target.value === "") {
          onBound(null);
          return;
        }
        const next = Number(event.target.value);
        if (!Number.isFinite(next)) return;
        onBound(scale ? snapBound(next, scale) : next);
      }}
      className={FIELD}
    />
  );
}

function RangeSlider({
  range,
  label,
  scale,
  choice,
  onChange,
}: {
  range: ChipRange;
  label: string;
  scale: { lo: number; hi: number; step: number } | null;
  choice: LogFilterChoice;
  onChange: (choice: LogFilterChoice) => void;
}) {
  const rank = isRankChip(range.id);
  const ends = scale ? sliderEnds(range, scale) : null;
  const write = (lo: number | null, hi: number | null) => onChange(setChipRange(choice, range.id, lo, hi));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5 text-caption text-fg-muted">
        <span className="min-w-24 font-medium text-fg-soft">{label}</span>
        <BoundField id={range.id} side="lo" label={`${label} from`} value={range.lo} scale={scale} onBound={(next) => write(next, range.hi)} />
        <span>to</span>
        <BoundField id={range.id} side="hi" label={`${label} to`} value={range.hi} scale={scale} onBound={(next) => write(range.lo, next)} />
        {rank ? (
          <>
            <button type="button" data-rank-preset="challenging" onClick={() => write(CHALLENGING_RANGE.lo, CHALLENGING_RANGE.hi)} className={PRESET}>
              Challenging
            </button>
            <button type="button" data-rank-preset="favorable" onClick={() => write(FAVORABLE_RANGE.lo, FAVORABLE_RANGE.hi)} className={PRESET}>
              Favorable
            </button>
          </>
        ) : null}
      </div>
      {scale && ends ? (
        <Slider.Root
          min={scale.lo}
          max={scale.hi === scale.lo ? scale.lo + scale.step : scale.hi}
          step={scale.step}
          value={ends}
          onValueChange={(next) => write(next[0] ?? scale.lo, next[1] ?? scale.hi)}
          className="relative flex h-8 w-full touch-none items-center select-none max-sm:h-11"
        >
          <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-control">
            <Slider.Range className="absolute h-full rounded-full bg-range" />
          </Slider.Track>
          <Slider.Thumb aria-label={`${label} from`} className={cn("block size-5 rounded-full bg-fg shadow-thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indicator max-sm:size-11")} />
          <Slider.Thumb aria-label={`${label} to`} className={cn("block size-5 rounded-full bg-fg shadow-thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indicator max-sm:size-11")} />
        </Slider.Root>
      ) : null}
    </div>
  );
}

/** A dual slider, typed bounds, and ranking presets for each range chip that is on. */
export function FilterRange({
  choice,
  labels,
  games,
  showRankWindow = false,
  onChange,
  onRankWindow,
}: {
  choice: LogFilterChoice;
  labels: ReadonlyMap<string, string>;
  games: readonly LogGame[];
  showRankWindow?: boolean;
  onChange: (choice: LogFilterChoice) => void;
  onRankWindow?: (window: RankWindow) => void;
}) {
  const ranges = choice.chips.flatMap((token) => {
    const id = token.split(":")[0] ?? "";
    const range = rangeOn(choice.chips, id);
    return range && labels.has(id) ? [range] : [];
  });
  if (ranges.length === 0) return null;
  const rankingOn = showRankWindow && ranges.some((range) => isRankChip(range.id));
  return (
    <div className="flex flex-col gap-2" aria-label="Active ranges">
      {rankingOn && onRankWindow ? (
        <div data-rank-window-slider="">
          <RankWindowSwitch choice={choice} onChange={onRankWindow} />
        </div>
      ) : null}
      {ranges.map((range) => (
        <RangeSlider key={range.id} range={range} label={labels.get(range.id) ?? range.id} scale={rangeScale(games, range.id)} choice={choice} onChange={onChange} />
      ))}
    </div>
  );
}
