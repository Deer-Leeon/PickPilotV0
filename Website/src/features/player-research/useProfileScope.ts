"use client";

import { useState } from "react";
import type { ProfileScope } from "@/data/types";
import { useLocateStandOut } from "@/hooks/useLocateStandOut";
import { splitTarget, type SplitKind } from "@/lib/research/standOuts/targets";

/**
 * A breakdown module's Last 5 or Season toggle. It turns to Season when a
 * stand-out about one of the module's rows is chosen, because the stand-out
 * quotes the season share.
 */
export function useProfileScope(kind: SplitKind) {
  const [scope, setScope] = useState<ProfileScope>("season");
  useLocateStandOut((targets) => {
    if (targets.some((target) => splitTarget(target)?.kind === kind)) setScope("season");
  });
  return [scope, setScope] as const;
}
