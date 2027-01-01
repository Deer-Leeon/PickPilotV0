"use client";

import { useState } from "react";
import { Slider } from "radix-ui";
import { blurOnEnter } from "@/components/ui/searchInput";
import { cn } from "@/lib/cn";
import {
  CHALLENGING_RANGE,
  FAVORABLE_RANGE,
  isRankChip,
  isSeasonRank,
  openEnds,
  parseRangeToken,
  rangeScale,
  setChipRange,
  sliderEnds,
  snapBound,
  unansweredGames,
  type ChipRange,
  type FilterChip,
  type LogFilterChoice,
  type LogGame,
  type RangeScale,
} from "@/lib/research/logFilters";
import type { RankWindow } from "@/lib/research/oppFilterRanks";
import { RankWindowSwitch } from "./RankWindowSwitch";

const FIELD = "w-14 rounded-md bg-control px-1.5 py-1 text-name text-fg max-sm:h-11 max-sm:w-16";
const PRESET = "rounded-md bg-control px-2 py-1 text-caption font-medium text-fg-soft hover:bg-control-hover active:bg-control-hover max-sm:h-11";

/**
 * One typed end of a range. An open end shows the end of the scale. The chart
 * follows each keystroke that is already a usable bound; "2" on the way to
 * "25" waits, and leaving the field settles whatever is there.
 */
function BoundField({ id, side, label, range, scale, onBound }: { id: string; side: "lo" | "hi"; label: string; range: ChipRange; scale: RangeScale | null; onBound: (next: number | null) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const other = side === "lo" ? range.hi : range.lo;
  const usable = (value: number) => (!scale || (value >= scale.lo && value <= scale.hi)) && (other === null || (side === "lo" ? value <= other : value >= other));
  const settle = (value: number) => onBound(scale ? snapBound(value, scale) : value);
  return (
    <input
      type="number"
      inputMode="decimal"
      step={scale?.step ?? 1}
      data-range-lo={side === "lo" ? id : undefined}
      data-range-hi={side === "hi" ? id : undefined}
      aria-label={label}
      value={draft ?? range[side] ?? scale?.[side] ?? ""}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        if (text === "") onBound(null);
        else if (Number.isFinite(Number(text)) && usable(Number(text))) settle(Number(text));
      }}
      onBlur={() => {
        if (draft !== null && draft !== "" && Number.isFinite(Number(draft)) && !usable(Number(draft))) settle(Number(draft));
        setDraft(null);
      }}
      onKeyDown={blurOnEnter}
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
  scale: RangeScale | null;
  choice: LogFilterChoice;
  onChange: (choice: LogFilterChoice) => void;
}) {
  const rank = isRankChip(range.id);
  const ends = scale ? sliderEnds(range, scale) : null;
  const write = (lo: number | null, hi: number | null) => {
    const [nextLo, nextHi] = scale ? openEnds(range.id, lo ?? scale.lo, hi ?? scale.hi, scale) : [lo, hi];
    onChange(setChipRange(choice, range.id, nextLo, nextHi));
  };
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-1.5 text-caption text-fg-muted">
        <span className="min-w-0 flex-1 pt-1 font-medium text-fg-soft">{label}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          <BoundField id={range.id} side="lo" label={`${label} from`} range={range} scale={scale} onBound={(next) => write(next, range.hi)} />
          <span>to</span>
          <BoundField id={range.id} side="hi" label={`${label} to`} range={range} scale={scale} onBound={(next) => write(range.lo, next)} />
        </div>
      </div>
      {scale && ends ? (
        <Slider.Root
          min={scale.lo}
          max={scale.hi === scale.lo ? scale.lo + scale.step : scale.hi}
          step={scale.step}
          value={ends}
          onValueChange={(next) => write(next[0] ?? scale.lo, next[1] ?? scale.hi)}
          className="relative flex h-7 w-full touch-none items-center select-none max-sm:h-11"
        >
          <Slider.Track className="relative h-2 w-full grow rounded-full bg-fg/20">
            <Slider.Range className="absolute inset-y-0 rounded-full bg-range" />
          </Slider.Track>
          <Slider.Thumb aria-label={`${label} from`} className={cn("block size-5 rounded-full bg-fg shadow-thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indicator max-sm:size-11")} />
          <Slider.Thumb aria-label={`${label} to`} className={cn("block size-5 rounded-full bg-fg shadow-thumb focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indicator max-sm:size-11")} />
        </Slider.Root>
      ) : (
        <p className="text-caption text-fg-muted">No data in these seasons.</p>
      )}
      {rank ? (
        <div className="flex items-center gap-1.5">
          <button type="button" data-rank-preset="challenging" onClick={() => write(CHALLENGING_RANGE.lo, CHALLENGING_RANGE.hi)} className={PRESET}>
            Challenging
          </button>
          <button type="button" data-rank-preset="favorable" onClick={() => write(FAVORABLE_RANGE.lo, FAVORABLE_RANGE.hi)} className={PRESET}>
            Favorable
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** A dual slider, typed bounds, and ranking presets for each range chip that is on, then the games left out for having no figure. */
export function FilterRange({
  choice,
  catalog,
  games,
  onChange,
  onRankWindow,
}: {
  choice: LogFilterChoice;
  catalog: readonly FilterChip[];
  games: readonly LogGame[];
  onChange: (choice: LogFilterChoice) => void;
  onRankWindow: (window: RankWindow) => void;
}) {
  const ranges = choice.chips.flatMap((token) => parseRangeToken(token) ?? []);
  if (ranges.length === 0) return null;
  const chips = new Map(catalog.map((chip) => [chip.id, chip]));
  const label = (id: string) => chips.get(id)?.label ?? id;
  const unanswered = unansweredGames(games, choice.chips);
  return (
    <div className="flex flex-col gap-2.5" aria-label="Active ranges">
      {ranges.some((range) => isRankChip(range.id) && !isSeasonRank(range.id)) ? (
        <div data-rank-window-slider="">
          <RankWindowSwitch choice={choice} onChange={onRankWindow} />
        </div>
      ) : null}
      {ranges.map((range) => (
        <RangeSlider key={range.id} range={range} label={label(range.id)} scale={chips.get(range.id)?.noData ? null : rangeScale(games, range.id)} choice={choice} onChange={onChange} />
      ))}
      {unanswered.count > 0 ? (
        <p data-filter-unanswered="" className="text-caption text-fg-muted tabular-nums">
          {unanswered.count === 1 ? "1 game" : `${unanswered.count} games`} left out with no data for {unanswered.ids.map(label).join(", ")}.
        </p>
      ) : null}
    </div>
  );
}
