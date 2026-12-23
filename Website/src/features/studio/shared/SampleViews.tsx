"use client";

import type { ReactNode } from "react";
import { useStarted } from "@/hooks/useStarted";

/**
 * One block per sample. The switch whose radios carry the same scope shows the
 * matching block. The figures are already here, so the swap does not wait on the page's scripts.
 * With `first`, the page arrives with that block alone and the rest follow once it has started,
 * for a block too heavy to send once per sample.
 */
export function SampleViews<T extends string>({
  scope,
  samples,
  className,
  first,
  children,
}: {
  scope: string;
  samples: readonly T[];
  className?: string;
  first?: T;
  children: (sample: T) => ReactNode;
}) {
  const started = useStarted();
  return (
    <div data-sample-views="" className={className}>
      {samples.map((sample) => (
        <div key={sample} data-sample-for={scope} data-sample-view={sample}>
          {first === undefined || started || sample === first ? children(sample) : null}
        </div>
      ))}
    </div>
  );
}
