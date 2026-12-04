import type { ReactNode } from "react";

/** A game tab's controls, in one row above its cards. In a narrow column they wrap under each other. */
export function GameTabToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">{children}</div>;
}
