"use client";

import { statChoices } from "@/components/research/statChoices";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import { ButtonTabs, tabClass } from "@/components/ui/Tabs";
import type { PlayerProp, StatId } from "@/data/types";
import { cn } from "@/lib/cn";
import { lineNumber } from "@/lib/research/propWording";
import { availableStats, isYesNo, STAT_FAMILIES } from "@/lib/research/stats";
import { splitChartStats } from "@/lib/research/chartMarket";

/** The chart's stat tabs. With `offered`, the four main stats lead and the rest sit in a grouped menu. */
export function StatTabs({
  props,
  value,
  onChange,
  offered,
  hrefFor,
}: {
  props: readonly PlayerProp[];
  value: StatId;
  onChange: (stat: StatId) => void;
  offered?: readonly StatId[];
  hrefFor?: (stat: StatId) => string;
}) {
  const tab = (stat: StatId) => ({ value: stat, label: STAT_FAMILIES[stat].label });
  if (!offered) return <ButtonTabs label="Market" tabs={availableStats(props).map(tab)} value={value} onChange={onChange} size="md" />;
  const { main, rest } = splitChartStats(offered);
  const posted = new Map(props.map((prop) => [prop.stat, prop]));
  const { groups, options } = statChoices(
    rest,
    (stat) => {
      const prop = posted.get(stat);
      if (!prop) return <span className="text-fg-subtle">No line</span>;
      return <span className="font-semibold text-fg">{isYesNo(stat) ? "Yes" : lineNumber(prop)}</span>;
    },
    hrefFor,
  );
  const chosen = rest.includes(value) ? STAT_FAMILIES[value] : null;
  return (
    <div data-stat-tabs="" className="flex items-center justify-between gap-4 @md:justify-start @md:gap-6">
      <ButtonTabs label="Market" tabs={main.map((stat) => ({ ...tab(stat), short: STAT_FAMILIES[stat].shortLabel }))} value={value} onChange={onChange} hrefFor={hrefFor} size="md" className="min-w-0 flex-1 justify-between gap-1! @md:flex-none @md:justify-start @md:gap-6!" />
      {rest.length > 0 ? (
        <ChoiceMenu
          label="More stats"
          triggerLabel={chosen ? `More stats: ${chosen.label}` : "More stats"}
          options={options}
          groups={groups}
          value={chosen ? value : null}
          onSelect={(next) => {
            const stat = rest.find((id) => id === next);
            if (stat) onChange(stat);
          }}
          menuClassName="w-80 max-h-[28rem]"
          className={cn(tabClass(Boolean(chosen), "md"), "rounded-b-none! px-0! py-2.5! hover:bg-transparent!", chosen ? "text-fg!" : "text-fg-muted! hover:text-fg-soft!", "max-sm:min-h-11")}
        >
          {chosen ? (
            <>
              <span className="@lg:hidden">{chosen.shortLabel}</span>
              <span className="@max-lg:hidden">{chosen.label}</span>
            </>
          ) : (
            "More"
          )}
        </ChoiceMenu>
      ) : null}
    </div>
  );
}
