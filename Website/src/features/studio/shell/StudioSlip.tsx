"use client";

import { useState } from "react";
import { BookBadge } from "@/components/media/BookBadge";
import { TeamLogo } from "@/components/media/TeamLogo";
import type { ShellGame } from "@/data/types";
import { blurOnEnter } from "@/components/ui/searchInput";
import { boardGameId } from "@/features/slip/legs";
import { SLIP_EMPTY } from "@/features/slip/slipCopy";
import type { SlipLeg } from "@/features/slip/slipStore";
import { useSlip } from "@/features/slip/useSlip";
import { cn } from "@/lib/cn";
import { formatPercent } from "@/lib/format";
import { rateToneClass } from "@/components/research/rateTone";
import { formatOdds } from "@/lib/research/odds";
import { decimalToAmerican, parlayDecimal } from "@/lib/research/parlay";
import { fieldLabel } from "../shared/styles";

/**
 * The research slip's body inside the side panel, wired to the same store as
 * the rest of the app. The panel draws the title row.
 */
export function StudioSlip({ games }: { games: readonly ShellGame[] }) {
  const { legs, remove, clear } = useSlip();
  const [stake, setStake] = useState("10");
  const [copied, setCopied] = useState(false);
  const prices = legs.flatMap((leg) => (leg.price === null ? [] : [leg.price]));
  const unpriced = prices.length < legs.length;
  const decimal = unpriced ? null : parlayDecimal(prices);
  const american = decimal === null ? null : decimalToAmerican(decimal);
  const amount = Number(stake);
  const stakeOk = stake.trim() !== "" && Number.isFinite(amount) && amount >= 0;
  const toWin = decimal !== null && stakeOk ? amount * (decimal - 1) : null;
  const payout = decimal !== null && stakeOk ? amount * decimal : null;
  const banner = correlation(legs);

  const copy = async () => {
    const text = legs.map((leg) => [leg.title, leg.subtitle, leg.price === null ? null : formatOdds(leg.price)].filter(Boolean).join(" · ")).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (legs.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8 py-10 text-center">
        <p className="text-body font-medium text-fg">{SLIP_EMPTY.title}</p>
        <p className="mt-2 text-label text-fg-muted">{SLIP_EMPTY.description}</p>
      </div>
    );
  }

  return (
    <>
      {banner ? <p className="px-4 pb-1 text-label font-medium text-good-fg">{banner}</p> : null}
      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2">
        {legs.map((leg) => {
          const team = teamFor(leg, games);
          return (
            <li key={leg.id} className="flex items-center gap-3 rounded-lg bg-card px-3 py-2.5">
              {team ? <TeamLogo team={team} className="size-8!" /> : null}
              <span className="min-w-0 flex-1">
                <span className="block text-body font-medium text-fg">{leg.title}</span>
                <span className="mt-0.5 block text-label text-fg-muted">{leg.subtitle}</span>
                <HitRate leg={leg} />
              </span>
              {leg.price === null ? (leg.book ? <BookBadge book={leg.book} /> : null) : <span className="shrink-0 rounded-md bg-inset px-2 py-1 text-body font-semibold text-fg tabular-nums">{formatOdds(leg.price)}</span>}
              <button
                type="button"
                aria-label={`Remove ${leg.title}`}
                onClick={() => remove(leg.id)}
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-name text-fg-muted hover:bg-raised hover:text-fg"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
      <div className="p-4">
        {american !== null ? (
          <p className="flex items-baseline justify-between">
            <span className={fieldLabel}>Parlay odds</span>
            <span className="text-name font-semibold text-accent-fg tabular-nums">{formatOdds(american)}</span>
          </p>
        ) : unpriced ? (
          <p className="text-label text-fg-muted">Parlay odds need a price on every pick.</p>
        ) : null}
        <label className={`mt-3 block ${fieldLabel}`}>
          Stake
          <input
            value={stake}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            onKeyDown={blurOnEnter}
            onChange={(event) => {
              setStake(event.target.value);
              setCopied(false);
            }}
            className="mt-1 w-full rounded-lg bg-inset px-3 py-2 text-body text-fg tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent max-sm:text-name"
          />
        </label>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Readout label="To win" value={toWin} />
          <Readout label="Total payout" value={payout} />
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => clear()} className="flex-1 rounded-lg bg-raised py-2.5 text-label font-medium text-fg-soft hover:bg-active hover:text-fg">
            Clear picks
          </button>
          <button type="button" onClick={() => void copy()} className="flex-1 rounded-lg bg-accent py-2.5 text-label font-semibold text-selected-fg hover:brightness-105">
            {copied ? "Copied" : "Copy picks"}
          </button>
        </div>
      </div>
    </>
  );
}

function HitRate({ leg }: { leg: SlipLeg }) {
  if (leg.hits === null || !leg.sample) return null;
  const rate = leg.hits / leg.sample;
  return (
    <span className="mt-0.5 block text-label tabular-nums">
      <span className={cn("font-semibold", rateToneClass(rate))}>{formatPercent(rate)}</span>
      <span className="text-fg-muted">
        {" "}
        · {leg.hits} of {leg.sample}
      </span>
    </span>
  );
}

function Readout({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="rounded-lg bg-inset px-3 py-2">
      <p className={fieldLabel}>{label}</p>
      <p className="mt-0.5 text-body font-semibold text-fg tabular-nums">{value === null ? "—" : dollars(value)}</p>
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
  if ([...counts.values()].some((count) => count >= 2)) return "Two or more picks are from the same game";
  if (counts.size >= 2) return "Picks from different games";
  return null;
}

function teamFor(leg: SlipLeg, games: readonly ShellGame[]) {
  const gameId = boardGameId(leg.id);
  const game = games.find((entry) => entry.id === gameId);
  if (!game) return null;
  if (leg.id.endsWith(":away")) return game.away.team;
  if (leg.id.endsWith(":home")) return game.home.team;
  return null;
}
