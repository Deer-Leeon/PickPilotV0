"use client";

import { DEFAULT_BOARD_FILTERS } from "@/lib/research/broadcast/boardFilters";
import { BOARD_SAMPLE_LABELS, BOARD_SAMPLE_NAMES } from "@/lib/research/broadcast/boardSample";
import { BoardMenu } from "./BoardMenu";
import type { BoardModel } from "./useBoard";

/** How many games the bars and hit rates cover. */
export function BoardSampleMenu({ board }: { board: BoardModel }) {
  const { offer, sample } = board;
  return (
    <BoardMenu
      name="sample"
      label="Choose a sample"
      prefix="Sample"
      current={BOARD_SAMPLE_NAMES[sample]}
      on={sample !== DEFAULT_BOARD_FILTERS.sample}
      options={offer.samples.map((value) => ({ value, label: value === "season" ? "Season" : `${BOARD_SAMPLE_NAMES[value]} games` }))}
      value={sample}
      onSelect={(value) => {
        const next = offer.samples.find((entry) => entry === value);
        if (next) board.setSample(next);
      }}
    >
      {BOARD_SAMPLE_LABELS[sample]}
    </BoardMenu>
  );
}
