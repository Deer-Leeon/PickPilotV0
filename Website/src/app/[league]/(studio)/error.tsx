"use client";

import { EmptyState } from "@/components/ui/EmptyState";

/** Catches anything a Studio page throws, and keeps the frame and navigation usable around it. */
export default function StudioError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 py-4 sm:px-6">
      <EmptyState
        className="flex-1 rounded-xl bg-card"
        title="Something went wrong"
        description="This page could not be loaded. Your research slip is safe."
        action={
          <button type="button" onClick={reset} className="rounded-lg bg-accent px-4 py-2.5 text-label font-semibold text-selected-fg hover:brightness-105">
            Try again
          </button>
        }
      />
    </div>
  );
}
