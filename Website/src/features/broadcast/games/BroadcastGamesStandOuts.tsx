"use client";

import { Suspense } from "react";
import { StandOutList } from "@/components/ui/StandOutList";
import type { SlateDate } from "@/data/types";
import type { StandOut } from "@/lib/research/standOuts/standOut";
import { defaultSlateDate } from "@/lib/slateDate";
import { useBroadcastDate } from "../broadcastParams";

interface BroadcastGamesStandOutsProps {
  dates: readonly SlateDate[];
  /** One list per slate date, worked out on the server. */
  lists: Readonly<Record<string, readonly StandOut[]>>;
}

/** Broadcast Games' Stand Outs for the date in the URL. Until the URL is read it shows tonight's list. */
export function BroadcastGamesStandOuts(props: BroadcastGamesStandOutsProps) {
  const today = defaultSlateDate(props.dates);
  return (
    <Suspense fallback={<StandOutList key={today} items={props.lists[today] ?? []} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl({ dates, lists }: BroadcastGamesStandOutsProps) {
  const { selectedDate } = useBroadcastDate(dates);
  return <StandOutList key={selectedDate} items={lists[selectedDate] ?? []} />;
}
