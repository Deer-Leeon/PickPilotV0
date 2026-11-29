"use client";

import { useState } from "react";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { Game } from "@/data/types";
import { useSlip } from "@/features/slip/useSlip";
import type { SlipLeg } from "@/features/slip/slipStore";
import { cn } from "@/lib/cn";
import { formatOdds } from "@/lib/research/odds";
import { decimalToAmerican, parlayDecimal } from "@/lib/research/parlay";

/** The research slip, docked beside the slate and wired to the same store as the rest of the app. */
export function StudioDockedSlip({ games, surface }: { games: readonly Game[]; surface?: string }) {
  const { legs, remove, clear } = useSlip();
  const [stake, setStake] = useState("10");
  const [copied, setCopied] = useState(false);
  const prices = legs.map((leg) => leg.price);
  const decimal = parlayDecimal(prices);
  const american = decimal === null ? null : decimalToAmerican(decimal);
  const amount = Number(stake);
  const stakeOk = stake.trim() !== "" && Number.isFinite(amount) && amount >= 0;
  const toWin = decimal !== null && stakeOk ? amount * (decimal - 1) : null;
  const payout = decimal !== null && stakeOk ? amount * decimal : null;
  const banner = correlation(legs);

  const lock = async () => {
    const text = legs
      .map((leg) => `${leg.title} · ${formatOdds(leg.price)}${leg.book ? ` ${leg.book}` : ""}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside className={cn("flex w-full shrink-0 flex-col border-white/10 lg:h-full lg:w-[320px] lg:border-l", surface ?? "bg-[#0E1117]")}>
      <div className="border-b border-white/10 px-4 py-3">
        <p className="font-[family-name:var(--font-studio-display)] text-[22px] leading-none font-bold tracking-tight text-white uppercase">
          Research slip · {legs.length} {legs.length === 1 ? "leg" : "legs"}
        </p>
        {banner ? <p className="mt-2 text-xs text-emerald-300">{banner}</p> : null}
      </div>
      {legs.length === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="text-sm text-warm">Your betslip is empty.</p>
          <p className="mt-2 text-xs leading-relaxed text-warm-muted">Add a pick to see hit rates, odds and how your parlay stacks up.</p>
        </div>
      ) : (
      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {legs.map((leg) => {
          const team = teamFor(leg, games);
          return (
            <li key={leg.id} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2 py-2">
              {team ? <TeamLogo team={team} className="size-8!" /> : <span className="size-8 shrink-0 rounded-lg bg-white/5" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-white">{leg.title}</span>
                <span className="block text-[10px] text-warm-muted tabular-nums">
                  {formatOdds(leg.price)}
                  {leg.book ? ` ${leg.book}` : ""}
                </span>
              </span>
              <button type="button" aria-label={`Remove ${leg.title}`} onClick={() => remove(leg.id)} className="px-1 text-sm text-warm-muted hover:text-warm">
                ×
              </button>
            </li>
          );
        })}
      </ul>
      )}
      {legs.length > 0 ? (
      <div className="border-t border-white/10 p-4">
        {american !== null ? (
          <p className="text-center text-sm text-amber-200 tabular-nums">{formatOdds(american)}</p>
        ) : null}
        <label className="mt-3 block text-[10px] tracking-[0.14em] text-warm-muted uppercase">
          Stake
          <input
            value={stake}
            inputMode="decimal"
            onChange={(event) => {
              setStake(event.target.value);
              setCopied(false);
            }}
            className="mt-1 w-full rounded-lg bg-black/40 px-3 py-2 text-sm text-white tabular-nums outline-none focus:ring-1 focus:ring-amber-400/60"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <Readout label="To win" value={toWin} />
          <Readout label="Total payout" value={payout} />
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => clear()} className="flex-1 rounded-lg bg-white/5 py-2 text-xs text-warm-muted hover:text-warm">
            Clear Legs
          </button>
          <button type="button" onClick={() => void lock()} className="flex-1 rounded-lg bg-amber-400 py-2 text-xs font-semibold text-black">
            {copied ? "Copied" : "Lock Slip"}
          </button>
        </div>
      </div>
      ) : null}
    </aside>
  );
}

function Readout({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-lg bg-black/30 px-2 py-2">
      <p className="text-[9px] tracking-[0.14em] text-warm-muted uppercase">{label}</p>
      <p className="mt-1 text-sm text-white tabular-nums">{value === null ? "—" : dollars(value)}</p>
    </div>
  );
}

function dollars(value: number): string {
  return `$${value.toFixed(2)}`;
}

/** Board legs carry the game id. Prop legs do not, so they never invent a correlation. */
function correlation(legs: readonly SlipLeg[]): string | null {
  const counts = new Map<string, number>();
  for (const leg of legs) {
    const gameId = boardGameId(leg.id);
    if (gameId) counts.set(gameId, (counts.get(gameId) ?? 0) + 1);
  }
  if ([...counts.values()].some((count) => count >= 2)) return "✓ Same-Game Correlation Detected";
  if (counts.size >= 2) return "Multi-Game Slate Slip";
  return null;
}

function boardGameId(id: string): string | null {
  const match = /^([^:]+):(spread|moneyline|total):/.exec(id);
  return match?.[1] ?? null;
}

function teamFor(leg: SlipLeg, games: readonly Game[]) {
  const gameId = boardGameId(leg.id);
  const game = games.find((entry) => entry.id === gameId);
  if (!game) return null;
  if (leg.id.endsWith(":away")) return game.away.team;
  if (leg.id.endsWith(":home")) return game.home.team;
  return null;
}
