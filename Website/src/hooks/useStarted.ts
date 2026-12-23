import { startTransition, useEffect, useState } from "react";
import { useHydrated } from "./useHydrated";

/**
 * False in the server's HTML and until the page has started, true from then
 * on. A screen opened later starts at true. Use it to leave what is off screen
 * out of the first HTML, so the page arrives sooner.
 */
export function useStarted(): boolean {
  const hydrated = useHydrated();
  const [started, setStarted] = useState(hydrated);
  useEffect(() => {
    startTransition(() => setStarted(true));
  }, []);
  return started;
}
