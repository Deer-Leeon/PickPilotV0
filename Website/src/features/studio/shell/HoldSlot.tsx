"use client";

import { Suspense, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * `fallback` is the first paint. Once `children` have rendered, a later
 * navigation keeps that tree on screen and swaps it only when the next one
 * is ready, so a slow page never drops back to the skeleton.
 */
export function HoldSlot({ fallback = null, children }: { fallback?: ReactNode; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<ReactNode>(null);
  return (
    <Suspense fallback={ready ? shown : fallback}>
      <KeepShown node={children} onShown={setShown} onReady={setReady} />
    </Suspense>
  );
}

function KeepShown({ node, onShown, onReady }: { node: ReactNode; onShown: (node: ReactNode) => void; onReady: (ready: boolean) => void }) {
  useLayoutEffect(() => {
    onShown(node);
    onReady(true);
  }, [node, onShown, onReady]);
  return node;
}
