"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChoiceMenu } from "@/components/ui/ChoiceMenu";
import type { NavIndex } from "@/data/types";
import { useGameHref } from "@/hooks/useGameHref";
import { cn } from "@/lib/cn";
import { crumbsFor, type Crumb } from "./crumbs";

interface BreadcrumbProps {
  league: string;
  leagueName: string;
  nav: NavIndex;
}

/**
 * Where the user is, in the top bar: date › game › player. A step with a
 * choice is a menu that moves the page; the last crumb is the page itself.
 * Reads the query, so it sits in a Suspense boundary.
 */
export function Breadcrumb({ league, leagueName, nav }: BreadcrumbProps) {
  const pathname = usePathname();
  const dateParam = useSearchParams().get("date");
  const gameHref = useGameHref(league);
  const router = useRouter();
  const crumbs = crumbsFor({ pathname, dateParam, league, leagueName, nav, gameHref });

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 pl-1.5 text-label text-fg-muted md:flex">
      {crumbs.map((crumb, index) => (
        <Fragment key={`${crumb.kind}-${index}`}>
          {index > 0 ? <span aria-hidden="true" className="text-fg-faint">›</span> : null}
          <CrumbView crumb={crumb} isLast={index === crumbs.length - 1} onNavigate={(href) => router.push(href)} />
        </Fragment>
      ))}
    </nav>
  );
}

function CrumbView({ crumb, isLast, onNavigate }: { crumb: Crumb; isLast: boolean; onNavigate: (href: string) => void }) {
  const tone = cn(crumb.mono && "font-mono", isLast ? "font-semibold text-fg" : "text-fg-soft");
  if (crumb.kind === "menu") {
    return (
      <ChoiceMenu
        label={crumb.menuLabel}
        value={crumb.value}
        options={crumb.options}
        onSelect={(value) => {
          const option = crumb.options.find((item) => item.value === value);
          if (option) onNavigate(option.href);
        }}
        className={cn("text-label", tone)}
      >
        {crumb.label}
      </ChoiceMenu>
    );
  }
  if (crumb.kind === "link") {
    return (
      <Link href={crumb.href} className={cn("rounded-lg px-2.5 py-1.5 whitespace-nowrap transition-colors hover:bg-raised hover:text-fg", tone)}>
        {crumb.label}
      </Link>
    );
  }
  return (
    <span aria-current={isLast ? "page" : undefined} className={cn("truncate px-2.5 py-1.5", tone)}>
      {crumb.label}
    </span>
  );
}
