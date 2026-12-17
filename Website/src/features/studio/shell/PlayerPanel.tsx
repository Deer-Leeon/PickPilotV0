"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { PanelHeading } from "@/components/shell/PanelHeading";
import { SlipCount } from "@/components/shell/PanelButton";
import { usePanel, type PanelView } from "@/components/shell/panelStore";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { sectionTitle } from "../shared/styles";

const LAYERS = [
  { id: "performers", label: "Top performers" },
  { id: "standOuts", label: "Stand Outs" },
  { id: "slip", label: "Slip" },
] as const;

type PanelLayer = (typeof LAYERS)[number]["id"];

/**
 * Top performers, Stand Outs, and the slip, stacked in one card. A radio
 * shows one of them at once, so the card fades to it without leaving the page.
 * `initial` is the layer showing when this card mounts, which is the phone
 * sheet's view. On the docked card it is the top performers.
 */
export function PlayerPanel({
  initial = "performers",
  performers,
  standOuts,
  slip,
}: {
  initial?: PanelLayer;
  performers: ReactNode;
  standOuts: ReactNode;
  slip: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const name = useId();
  const panel = usePanel();
  useEffect(() => {
    const card = root.current;
    if (!card) return;
    const sync = () => {
      const shown = card.querySelector<HTMLInputElement>("input[data-panel-pick]:checked")?.value ?? "performers";
      for (const layer of card.querySelectorAll<HTMLElement>("[data-panel-layer]")) {
        const on = layer.getAttribute("data-panel-layer") === shown;
        layer.toggleAttribute("inert", !on);
        if (on) layer.removeAttribute("aria-hidden");
        else layer.setAttribute("aria-hidden", "true");
      }
    };
    sync();
    card.addEventListener("change", sync);
    return () => card.removeEventListener("change", sync);
  }, []);
  const selectCover = panel.selectPlayersCover;
  // A phone sheet mounts on the view that opened it. Remember that, so the card's name matches the layer on screen.
  useEffect(() => {
    if (initial === "performers") return;
    selectCover(initial);
  }, [initial, selectCover]);
  // The phone tab bar opens the sheet on Stand Outs or the slip. The radio follows that without a click of its own.
  useEffect(() => {
    if (panel.docked || panel.view == null) return;
    const card = root.current;
    const input = card?.querySelector<HTMLInputElement>(`input[data-panel-pick][value="${panel.view}"]`);
    if (!input || input.checked) return;
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, [panel.docked, panel.view]);
  const choose = (id: PanelLayer) => {
    panel.selectPlayersCover(id === "performers" ? null : (id as PanelView));
    if (!panel.docked && id !== "performers") panel.select(id);
  };
  return (
    <div ref={root} data-player-card="" className="flex min-h-0 flex-1 flex-col">
      <div role="radiogroup" aria-label="Side panel" className="grid shrink-0 grid-cols-3 bg-inset">
        {LAYERS.map((layer) => (
          <label
            key={layer.id}
            className={cn(
              "relative flex h-11 items-center justify-center px-1 text-center text-label font-semibold text-fg-muted transition-colors xl:h-8",
              "has-[:checked]:!bg-selected has-[:checked]:!text-selected-fg",
              "hover:text-fg",
            )}
          >
            <input
              type="radio"
              name={name}
              value={layer.id}
              data-panel-pick=""
              defaultChecked={layer.id === initial}
              onChange={() => choose(layer.id)}
              className="absolute inset-0 cursor-pointer appearance-none"
            />
            <span className="pointer-events-none">{layer.id === "slip" ? <>Slip · <SlipCount /></> : layer.label}</span>
          </label>
        ))}
      </div>
      <div data-panel-stack="" className="relative min-h-0 flex-1">
        <div data-panel-layer="performers" className="overflow-y-auto" aria-hidden={initial !== "performers"} inert={initial !== "performers"}>
          {performers}
        </div>
        <div data-panel-layer="standOuts" className="overflow-y-auto" aria-hidden={initial !== "standOuts"} inert={initial !== "standOuts"}>
          <div className="px-4 pt-4 pb-2">
            <PanelHeading slip={false} count={0} titleClassName={sectionTitle} hintClassName="mt-0.5 text-label text-fg-muted" />
          </div>
          {standOuts}
        </div>
        <SlipLayer open={initial === "slip"}>{slip}</SlipLayer>
      </div>
    </div>
  );
}

function SlipLayer({ open, children }: { open: boolean; children: ReactNode }) {
  const { legs } = useSlip();
  return (
    <div data-panel-layer="slip" className="overflow-y-auto" aria-hidden={!open} inert={!open}>
      <div className="px-4 pt-4 pb-2">
        <PanelHeading slip count={legs.length} titleClassName={sectionTitle} hintClassName="mt-0.5 text-label text-fg-muted" />
      </div>
      {children}
    </div>
  );
}