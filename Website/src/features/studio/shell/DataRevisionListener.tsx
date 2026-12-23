"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { DataPulse } from "@/data/dataChecks";
import { revisionCookie, watchRevision, type RevisionWatch } from "@/lib/revisionWatch";
import { dataRoutes } from "@/lib/routes";
import { useHearPulse } from "../shared/DataPulseProvider";

async function readPulse(league: string): Promise<DataPulse | null> {
  try {
    const response = await fetch(dataRoutes.revision(league), { cache: "no-store" });
    if (!response.ok) return null;
    const body = (await response.json()) as Partial<DataPulse>;
    return typeof body.revision === "number" && typeof body.now === "number" ? { revision: body.revision, checked: body.checked ?? null, now: body.now } : null;
  } catch {
    return null;
  }
}

/**
 * Refreshes the open page when newer data is published. The page asks for the
 * revision itself, so this works while the database is down. A database event
 * only makes it ask sooner. Each answer also says when the prices were last confirmed.
 */
export function DataRevisionListener({ league, url, anonKey, revision }: { league: string; url: string; anonKey: string; revision: number }) {
  const router = useRouter();
  const hear = useHearPulse();
  const loaded = useRef(revision);
  const newest = useRef(0);
  const watch = useRef<RevisionWatch | null>(null);

  useEffect(() => {
    // Only forward. After an older answer the cookie still names the newer save, and the next check asks again.
    if (revision > newest.current) {
      newest.current = revision;
      document.cookie = revisionCookie(revision);
    }
    loaded.current = revision;
  }, [revision]);

  useEffect(() => {
    const started = watchRevision({
      read: async () => {
        const pulse = await readPulse(league);
        if (!pulse) return null;
        // Times for a newer save arrive with the refresh, so an old price never looks freshly checked.
        hear(pulse.revision > loaded.current ? { ...pulse, checked: null } : pulse);
        return pulse.revision;
      },
      loaded: () => loaded.current,
      visible: () => document.visibilityState === "visible",
      refresh: (published) => {
        document.cookie = revisionCookie(published);
        router.refresh();
      },
    });
    watch.current = started;
    const ask = () => void started.check();
    document.addEventListener("visibilitychange", ask);
    window.addEventListener("focus", ask);
    return () => {
      document.removeEventListener("visibilitychange", ask);
      window.removeEventListener("focus", ask);
      started.stop();
    };
  }, [hear, league, router]);

  useEffect(() => {
    let closed = false;
    let close = () => {
      closed = true;
    };
    // The page is on screen before this library is asked for.
    void import("@supabase/supabase-js").then(({ createClient }) => {
      if (closed) return;
      const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const channel = client
        .channel("data-revision")
        .on("postgres_changes", { event: "*", schema: "public", table: "data_revision" }, () => void watch.current?.check())
        .subscribe();
      close = () => void client.removeChannel(channel);
    });
    return () => close();
  }, [anonKey, url]);

  return null;
}
