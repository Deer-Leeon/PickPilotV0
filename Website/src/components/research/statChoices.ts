import type { ReactNode } from "react";
import type { ChoiceGroup, ChoiceOption } from "@/components/ui/ChoiceList";
import type { StatId } from "@/data/types";
import { STAT_FAMILIES, statGroups } from "@/lib/research/stats";

/** Stats as grouped menu options. */
export function statChoices(stats: readonly StatId[], detail: (stat: StatId) => ReactNode = (stat) => STAT_FAMILIES[stat].shortLabel, href?: (stat: StatId) => string): { groups: ChoiceGroup[]; options: ChoiceOption[] } {
  const groups = statGroups(stats);
  return {
    groups: groups.map(({ id, label, short }) => ({ id, label, short })),
    options: groups.flatMap((group) => group.stats.map((stat) => ({ value: stat, label: STAT_FAMILIES[stat].label, detail: detail(stat), group: group.id, ...(href ? { href: href(stat) } : {}) }))),
  };
}
