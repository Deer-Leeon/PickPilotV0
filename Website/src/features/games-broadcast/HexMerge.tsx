"use client";

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode, type TransitionEvent } from "react";
import type { RadarAxis } from "@/data/types";
import { MergedHex, TeamHex } from "./TeamHex";

export interface HexBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface HexMergeProps {
  awayAbbr: string;
  homeAbbr: string;
  away: Record<RadarAxis, number>;
  home: Record<RadarAxis, number>;
  origin: { away: HexBox; home: HexBox };
  onClose: () => void;
  onOpenLineup: () => void;
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const TRAVEL = `transform 560ms ${EASE}`;
const CARD_WIDTH = 360;
const CARD_HEIGHT = 420;

/** Where the two side hexagons sit, read at the moment either one is clicked. */
export function readHexSpots(): { away: HexBox; home: HexBox } | null {
  const away = document.querySelector<HTMLElement>("[data-team-hex=\"away\"]")?.getBoundingClientRect();
  const home = document.querySelector<HTMLElement>("[data-team-hex=\"home\"]")?.getBoundingClientRect();
  if (!away || !home || away.width === 0 || home.width === 0) return null;
  return { away: toBox(away), home: toBox(home) };
}

/** Flies the two hexagons into one chart, then back to the side gaps. */
export function HexMerge({ awayAbbr, homeAbbr, away, home, origin, onClose, onOpenLineup }: HexMergeProps) {
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [atCenter, setAtCenter] = useState(reduced);
  const [returning, setReturning] = useState(false);
  const card = centerCard();

  useEffect(() => {
    if (reduced) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setAtCenter(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [reduced]);

  const close = useCallback(() => {
    if (returning) return;
    if (reduced || !atCenter) {
      onClose();
      return;
    }
    setReturning(true);
    setAtCenter(false);
  }, [atCenter, onClose, reduced, returning]);

  useEffect(() => {
    if (!returning) return;
    const timer = window.setTimeout(onClose, 760);
    return () => window.clearTimeout(timer);
  }, [onClose, returning]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const onMoveEnd = (from: HexBox) => (event: TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== "transform" || !returning) return;
    const current = event.currentTarget.getBoundingClientRect();
    if (near(current, from)) onClose();
  };

  return (
    <div data-hex-layer="" className="fixed inset-0 z-40">
      <button
        type="button"
        aria-label="Close the comparison"
        className="absolute inset-0 cursor-default"
        onClick={(event) => {
          const under = document.elementsFromPoint(event.clientX, event.clientY);
          const hit = (selector: string) => under.some((node) => node instanceof Element && node.closest(selector));
          if (hit("[data-lineup-faceoff]")) return;
          if (hit("[data-open-lineup]")) {
            onOpenLineup();
            return;
          }
          close();
        }}
      />
      <Flyer box={origin.away} card={card} atCenter={atCenter} reduced={reduced} onMoveEnd={onMoveEnd(origin.away)}>
        <TeamHex abbr={awayAbbr} ranks={away} opponent={home} tone="away" bare shapeOnly className="h-full w-full" />
      </Flyer>
      <Flyer box={origin.home} card={card} atCenter={atCenter} reduced={reduced} onMoveEnd={onMoveEnd(origin.home)}>
        <TeamHex abbr={homeAbbr} ranks={home} opponent={away} tone="home" bare shapeOnly className="h-full w-full" />
      </Flyer>
      <div
        className="fixed z-50 flex flex-col rounded-2xl border border-white/10 bg-[#0B0D10] p-4 shadow-[0_0_80px_rgba(0,0,0,0.65)]"
        data-hex-card=""
        style={{
          ...card,
          opacity: atCenter ? 1 : 0,
          transform: atCenter ? "scale(1)" : "scale(0.96)",
          transformOrigin: "center center",
          transition: reduced ? "none" : atCenter ? `opacity 320ms ${EASE} 240ms, transform 560ms ${EASE}` : `opacity 200ms ${EASE}, transform 200ms ${EASE}`,
          pointerEvents: atCenter ? "auto" : "none",
        }}
      >
        <div className="relative mb-2 text-center text-sm font-semibold text-white">
          <span className="text-amber-300">{awayAbbr}</span>
          <span className="px-2 text-fg-muted">and</span>
          <span className="text-emerald-300">{homeAbbr}</span>
          <button type="button" aria-label="Close" onClick={close} className="absolute top-0 right-0 px-1.5 text-sm text-warm-muted transition hover:text-warm">
            ×
          </button>
        </div>
        <MergedHex awayAbbr={awayAbbr} homeAbbr={homeAbbr} away={away} home={home} />
      </div>
    </div>
  );
}

function Flyer({
  box,
  card,
  atCenter,
  reduced,
  onMoveEnd,
  children,
}: {
  box: HexBox;
  card: HexBox;
  atCenter: boolean;
  reduced: boolean;
  onMoveEnd: (event: TransitionEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  const fade = atCenter ? `opacity 280ms ${EASE} 280ms` : `opacity 180ms ${EASE}`;
  const style: CSSProperties = {
    position: "fixed",
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
    opacity: atCenter ? 0 : 1,
    transform: atCenter ? flightTransform(box, card) : "translate3d(0, 0, 0) scale(1)",
    transformOrigin: "center center",
    pointerEvents: "none",
    zIndex: 45,
    willChange: "transform, opacity",
    transition: reduced ? "none" : `${TRAVEL}, ${fade}`,
  };
  return (
    <div style={style} inert onTransitionEnd={onMoveEnd}>
      {children}
    </div>
  );
}

function flightTransform(from: HexBox, to: HexBox): string {
  const scale = Math.min(to.width / from.width, to.height / from.height);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  return `translate3d(${dx}px, ${dy}px, 0) scale(${Number(scale.toFixed(3))})`;
}

function centerCard(): HexBox {
  return {
    left: window.innerWidth / 2 - CARD_WIDTH / 2,
    top: window.innerHeight / 2 - CARD_HEIGHT / 2,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  };
}

function toBox(rect: DOMRect): HexBox {
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function near(current: DOMRect, box: HexBox) {
  return Math.abs(current.left - box.left) < 2 && Math.abs(current.top - box.top) < 2;
}
