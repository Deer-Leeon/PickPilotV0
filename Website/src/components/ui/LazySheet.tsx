"use client";

import { lazy, Suspense, useState, type ComponentProps } from "react";

const Sheet = lazy(() => import("./Sheet").then((module) => ({ default: module.Sheet })));

/**
 * A `Sheet` whose code, and Radix Dialog with it, loads the first time it
 * opens. It stays mounted after that, so it can close (and hand back focus)
 * instead of vanishing.
 */
export function LazySheet(props: ComponentProps<typeof Sheet>) {
  const [loaded, setLoaded] = useState(false);
  if (props.open && !loaded) setLoaded(true);
  if (!loaded) return null;
  return (
    <Suspense fallback={null}>
      <Sheet {...props} />
    </Suspense>
  );
}
