import type { ReactNode } from "react";

/**
 * One block per sample. The switch whose radios carry the same scope shows the
 * matching block. The figures are already here, so the swap does not wait on the page's scripts.
 */
export function SampleViews<T extends string>({
  scope,
  samples,
  className,
  children,
}: {
  scope: string;
  samples: readonly T[];
  className?: string;
  children: (sample: T) => ReactNode;
}) {
  return (
    <div data-sample-views="" className={className}>
      {samples.map((sample) => (
        <div key={sample} data-sample-for={scope} data-sample-view={sample}>
          {children(sample)}
        </div>
      ))}
    </div>
  );
}
