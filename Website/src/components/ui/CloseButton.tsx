import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** The round × that closes a sheet or a card: 44px, no fill until pointed at. */
export function CloseButton({ className, "aria-label": label = "Close", ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-title leading-none text-fg-muted transition-colors hover:bg-raised hover:text-fg active:bg-raised",
        className,
      )}
      {...props}
    >
      <span aria-hidden>×</span>
    </button>
  );
}
