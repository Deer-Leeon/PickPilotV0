"use client";

import { Suspense, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * `fallback` is the first paint. Once `children` have rendered, a later
 * navigation keeps that tree on screen and swaps it only when the next one
 * is ready, so a slow page never drops back to the skeleton.
 */
export function HoldSlot({
  fallback = null,
  hydratedMark = false,
  children,
}: {
  fallback?: ReactNode;
  /** Marks `<html>` once this slot's page has hydrated, so a tap or a typed search is not lost on the server HTML. */
  hydratedMark?: boolean;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState<ReactNode>(null);
  return (
    <Suspense fallback={ready ? shown : fallback}>
      <KeepShown node={children} hydratedMark={hydratedMark} onShown={setShown} onReady={setReady} />
    </Suspense>
  );
}

function KeepShown({
  node,
  hydratedMark,
  onShown,
  onReady,
}: {
  node: ReactNode;
  hydratedMark: boolean;
  onShown: (node: ReactNode) => void;
  onReady: (ready: boolean) => void;
}) {
  useLayoutEffect(() => {
    onShown(node);
    onReady(true);
    if (hydratedMark) document.documentElement.setAttribute("data-hydrated", "");
  }, [node, hydratedMark, onShown, onReady]);
  return node;
}
