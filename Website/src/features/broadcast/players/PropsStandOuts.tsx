"use client";

import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { StatId } from "@/data/types";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { playerViewKey } from "@/lib/research/standOuts/studio/viewKeys";
import { usePropsParams } from "./propsParams";

interface PropsStandOutsProps {
  /** Keyed by `playerViewKey`, one list per posted market and sample. */
  lists: Readonly<Record<string, readonly StandOut[]>>;
  /** The market the page charts when the URL names none or one he has not posted. */
  defaultStat: StatId;
}

/**
 * Broadcast Players' Stand Outs for the market and sample in the URL, read
 * with the page's own hook, so the panel and the chart agree. Until the URL is
 * read it shows the default market over the last 10.
 */
export function PropsStandOuts(props: PropsStandOutsProps) {
  const fallback = playerViewKey(props.defaultStat, "l10");
  return (
    <Suspense fallback={<StandOutList key={fallback} items={props.lists[fallback] ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ lists, defaultStat }: PropsStandOutsProps) {
  const { params, sample } = usePropsParams();
  const shown = params.stat && lists[playerViewKey(params.stat, sample)] ? params.stat : defaultStat;
  const key = playerViewKey(shown, sample);
  return <StandOutList key={key} items={lists[key] ?? []} />;
}
