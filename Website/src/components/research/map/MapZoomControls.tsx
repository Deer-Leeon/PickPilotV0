import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { MAX_ZOOM, isZoomed, type MapZoom } from "@/lib/map/zoom";

function ZoomButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "flex size-11 items-center justify-center rounded-full bg-card/90 text-title leading-none text-fg shadow-lg transition-colors hover:bg-raised active:bg-raised disabled:text-fg-muted disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

/** Zoom in and out, and back to the whole map once zoomed: the same as a pinch, for a mouse, a keyboard or one hand. */
export function MapZoomControls({ view, onZoomIn, onZoomOut, onReset, className }: { view: MapZoom; onZoomIn: () => void; onZoomOut: () => void; onReset: () => void; className?: string }) {
  const zoomed = isZoomed(view);
  return (
    <div className={cn("flex gap-2", className)}>
      <ZoomButton aria-label="Zoom in" onClick={onZoomIn} disabled={view.k >= MAX_ZOOM}>
        <span aria-hidden>+</span>
      </ZoomButton>
      <ZoomButton aria-label="Zoom out" onClick={onZoomOut} disabled={!zoomed}>
        <span aria-hidden>−</span>
      </ZoomButton>
      {zoomed ? (
        <ZoomButton aria-label="Show the whole map" onClick={onReset}>
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
          </svg>
        </ZoomButton>
      ) : null}
    </div>
  );
}
