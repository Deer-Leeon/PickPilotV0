"use client";

import { statChoices } from "@/components/research/statChoices";
import { STAT_FAMILIES } from "@/lib/research/stats";
import type { PlayersColumnModel } from "../usePlayersColumn";
import { ColumnMenu, type ColumnMenuSpec, type InPlace } from "./ColumnMenu";

/** Longer names do not fit half the column. */
const LONGEST = 9;

export function statMenu({ stat, stats, setStat, search }: PlayersColumnModel): ColumnMenuSpec {
  const { label, shortLabel } = STAT_FAMILIES[stat];
  return {
    label: "Choose a stat",
    prefix: "Stat",
    value: stat,
    again: search.typed !== null,
    ...statChoices(stats),
    menuClassName: "w-80 max-h-[28rem]",
    onSelect: (value) => {
      const next = stats.find((id) => id === value);
      if (next) setStat(next);
    },
    current: label.length > LONGEST ? shortLabel : label,
  };
}

/** The stat every row shows. */
export function ColumnStatMenu({ column, inPlace }: { column: PlayersColumnModel; inPlace?: InPlace }) {
  return <ColumnMenu name="stat" spec={statMenu(column)} inPlace={inPlace} />;
}
