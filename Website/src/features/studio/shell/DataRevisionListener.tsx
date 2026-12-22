"use client";

import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refresh the open Studio page when keep-current bumps data_revision. */
export function DataRevisionListener({ url, anonKey, revision }: { url: string; anonKey: string; revision: number }) {
  const router = useRouter();
  useEffect(() => {
    const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const channel = client
      .channel("data-revision")
      .on("postgres_changes", { event: "*", schema: "public", table: "data_revision" }, (payload) => {
        const next = (payload.new as { revision?: number } | null)?.revision;
        if (typeof next === "number" && next !== revision) router.refresh();
      })
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [anonKey, revision, router, url]);
  return null;
}
