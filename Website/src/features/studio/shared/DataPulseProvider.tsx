"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { newestChecks, type DataChecks, type DataPulse } from "@/data/dataChecks";
import { REVISION_CHECK_MS } from "@/lib/revisionWatch";

interface Clock {
  checks: DataChecks | null;
  /** The server's time now, in milliseconds. */
  now: number;
}

const ClockContext = createContext<Clock>({ checks: null, now: 0 });
const HearContext = createContext<(pulse: DataPulse) => void>(() => undefined);

/** When the data on screen was last confirmed. Moves every 15 seconds, with or without a connection. */
export const useDataClock = () => useContext(ClockContext);
/** Hands over the answer an open page got. */
export const useHearPulse = () => useContext(HearContext);

/**
 * Holds the check times that came with the page and those asked for since.
 * Ages run on the server's clock, so a phone with the wrong time still shows
 * the right age. `initial` changes when the page refreshes.
 */
export function DataPulseProvider({ initial, children }: { initial: DataPulse; children: ReactNode }) {
  const [heard, setHeard] = useState<DataChecks | null>(null);
  const [ticked, setTicked] = useState(initial.now);
  /** How far the server's clock is ahead of this browser's. */
  const ahead = useRef<number | null>(null);

  useEffect(() => {
    ahead.current = initial.now - Date.now();
  }, [initial]);

  const hear = useCallback((pulse: DataPulse) => {
    ahead.current = pulse.now - Date.now();
    setTicked(pulse.now);
    setHeard((held) => newestChecks(held, pulse.checked));
  }, []);

  useEffect(() => {
    const tick = () => {
      if (ahead.current !== null) setTicked(Date.now() + ahead.current);
    };
    const timer = setInterval(tick, REVISION_CHECK_MS);
    // A phone stops timers in the background. The age is right again as soon as the page is back.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const now = Math.max(ticked, initial.now);
  const checks = useMemo(() => newestChecks(initial.checked, heard), [initial.checked, heard]);
  const value = useMemo(() => ({ checks, now }), [checks, now]);
  return (
    <HearContext value={hear}>
      <ClockContext value={value}>{children}</ClockContext>
    </HearContext>
  );
}
